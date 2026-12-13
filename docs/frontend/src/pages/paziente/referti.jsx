
import {
    useState,
    useEffect,
} from "react";

import {
    FileText,
    FileCheck,
    Download,
    ShieldCheck,
    Stethoscope,
    CalendarDays,
    Search,
    SearchX,
    RotateCcw,
    LoaderCircle,
    Info,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";

import {
    recuperaInfoReferto,
    scaricaReferto,
} from "../../services/referti";

import {
    recuperaMiePrenotazioni,
} from "../../services/prenotazioni";

import { recuperaEsami } from "../../services/esami";
import { recuperaMedici } from "../../services/medici";

import { formattaData } from "../../utils/formattazione";
import { scaricaPDF } from "../../utils/download";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";


function Referti() {

    const {
        token,
        logout,
    } = useAutenticazione();


    /* Stato dei dati */

    const [referti, setReferti] =
        useState([]);


    /* Stato della pagina */

    const [inCaricamento, setInCaricamento] =
        useState(true);

    const [errore, setErrore] =
        useState("");

    const [avviso, setAvviso] =
        useState("");

    const [tentativo, setTentativo] =
        useState(0);


    /* Ricerca dei referti */

    const [ricerca, setRicerca] =
        useState("");


    /* Gestione del download */

    const [downloadAttivo, setDownloadAttivo] =
        useState(null);

    const [erroreDownload, setErroreDownload] =
        useState("");


    /* Recupero dei dati dal backend */

    useEffect(() => {

        const controller = new AbortController();


        async function caricaDati() {

            setInCaricamento(true);
            setErrore("");
            setAvviso("");

            try {

                /* Recupero delle risorse iniziali */

                const [
                    risultatoPrenotazioni,
                    risultatoEsami,
                    risultatoMedici,
                ] = await Promise.allSettled([

                    recuperaMiePrenotazioni(
                        token,
                        controller.signal
                    ),

                    recuperaEsami(
                        controller.signal
                    ),

                    recuperaMedici(
                        controller.signal
                    ),

                ]);


                if (controller.signal.aborted) {
                    return;
                }


                if (
                    risultatoPrenotazioni.status === "rejected"
                ) {

                    throw risultatoPrenotazioni.reason;

                }


                const prenotazioni =
                    risultatoPrenotazioni.value;


                const esami =

                    risultatoEsami.status === "fulfilled"

                        ? risultatoEsami.value

                        : [];


                const medici =

                    risultatoMedici.status === "fulfilled"

                        ? risultatoMedici.value

                        : [];


                /* Selezione delle prenotazioni completate */

                const prenotazioniCompletate =
                    prenotazioni.filter(

                        prenotazione =>
                            prenotazione.stato === "COMPLETATA"

                    );


                /* Associazione dei nomi degli esami */

                const nomiEsami = new Map(

                    esami.map(esame => [

                        esame.id_esame,
                        esame.nome,

                    ])

                );


                /* Associazione dei nominativi dei medici */

                const nomiMedici = new Map(

                    medici.map(medico => [

                        medico.id_medico,

                        [medico.nome, medico.cognome]
                            .filter(Boolean)
                            .join(" "),

                    ])

                );


                /* Recupero dei referti associati */

                const risultatiReferti =
                    await Promise.allSettled(

                        prenotazioniCompletate.map(
                            async prenotazione => {

                                const referto =
                                    await recuperaInfoReferto(

                                        token,

                                        prenotazione.id_prenotazione,

                                        controller.signal

                                    );


                                return {

                                    ...referto,

                                    id_prenotazione:
                                        prenotazione.id_prenotazione,

                                    nomeEsame:

                                        nomiEsami.get(
                                            prenotazione.id_esame
                                        ) ||

                                        `Esame n. ${prenotazione.id_esame}`,

                                    nomeMedico:

                                        nomiMedici.get(
                                            prenotazione.id_medico
                                        ) ||

                                        `Medico n. ${prenotazione.id_medico}`,

                                    dataAppuntamento:

                                        prenotazione.data_appuntamento,

                                };

                            }
                        )

                    );


                if (controller.signal.aborted) {
                    return;
                }


                /* Verifica della sessione */

                const sessioneNonValida =
                    risultatiReferti.some(

                        risultato =>

                            risultato.status === "rejected" &&

                            risultato.reason?.stato === 401

                    );


                if (sessioneNonValida) {

                    logout();
                    return;

                }


                /* Conservazione dei referti recuperati */

                const refertiDisponibili =
                    risultatiReferti

                        .filter(
                            risultato =>
                                risultato.status === "fulfilled"
                        )

                        .map(
                            risultato => risultato.value
                        );


                setReferti(refertiDisponibili);


                /* Controllo degli errori parziali */

                const refertiNonRecuperati =
                    risultatiReferti.filter(

                        risultato =>
                            risultato.status === "rejected"

                    ).length;


                const avvisi = [];


                if (
                    risultatoEsami.status === "rejected" ||

                    risultatoMedici.status === "rejected"
                ) {

                    avvisi.push(

                        "Alcune informazioni sugli esami " +
                        "o sui medici non sono disponibili."

                    );

                }


                if (refertiNonRecuperati > 0) {

                    avvisi.push(

                        "Non è stato possibile recuperare " +

                        refertiNonRecuperati +

                        " dei referti associati alle " +
                        "prenotazioni completate."

                    );

                }


                setAvviso(avvisi.join(" "));


            } catch (errore) {

                if (controller.signal.aborted) {
                    return;
                }


                if (errore.stato === 401) {

                    logout();
                    return;

                }


                setErrore(errore.message);


            } finally {

                if (!controller.signal.aborted) {

                    setInCaricamento(false);

                }

            }
        }


        caricaDati();

        return () => controller.abort();

    }, [token, logout, tentativo]);


    /* Ricerca per nome dell'esame o del medico */

    const testoRicerca =
        ricerca.trim().toLowerCase();


    const refertiFiltrati = referti

        .filter(referto => {

            return (

                referto.nomeEsame
                    .toLowerCase()
                    .includes(testoRicerca)

                ||

                referto.nomeMedico
                    .toLowerCase()
                    .includes(testoRicerca)

            );

        })

        .sort((a, b) =>

            Date.parse(b.data_caricamento) -

            Date.parse(a.data_caricamento)

        );


    /* Download del referto */

    async function gestisciDownload(referto) {

        if (downloadAttivo !== null) {
            return;
        }


        setDownloadAttivo(
            referto.id_prenotazione
        );

        setErroreDownload("");


        try {

            const documento =
                await scaricaReferto(

                    token,

                    referto.id_prenotazione

                );


            await scaricaPDF(

                documento,

                `referto_${referto.id_referto}.pdf`

            );


        } catch (errore) {

            if (errore.stato === 401) {

                logout();
                return;

            }


            setErroreDownload(

                errore.stato === 404

                    ? "Il referto richiesto non è disponibile."

                    : errore.message

            );


        } finally {

            setDownloadAttivo(null);

        }
    }


    return (

        <div className="dashboard">

            {/* Intestazione */}

            <div className="dashboard-titolo">

                <h1>I miei referti</h1>

                <p>

                    Consulta e scarica
                    i tuoi referti diagnostici.

                </p>

            </div>


            {/* Errori di download */}

            {erroreDownload && (

                <Messaggio
                    tipo="danger"
                    onChiudi={() => setErroreDownload("")}
                >

                    {erroreDownload}

                </Messaggio>

            )}


            {/* Caricamento dei dati */}

            {inCaricamento ? (

                <Caricamento
                    messaggio="Caricamento dei referti..."
                />

            ) : errore ? (

                <div className="dashboard-errore">

                    <Messaggio tipo="danger">

                        {errore}

                    </Messaggio>


                    <Pulsante
                        variante="outline"
                        onClick={() =>
                            setTentativo(
                                precedente => precedente + 1
                            )
                        }
                    >

                        <RotateCcw size={18} />

                        Riprova

                    </Pulsante>

                </div>

            ) : (

                <>

                    {/* Avvisi relativi ai dati */}

                    {avviso && (

                        <div className="dashboard-errore">

                            <Messaggio tipo="warning">

                                {avviso}

                            </Messaggio>

                            <Pulsante
                                variante="outline"
                                disabilitato={
                                    downloadAttivo !== null
                                }
                                onClick={() =>
                                    setTentativo(
                                        precedente => precedente + 1
                                    )
                                }
                            >

                                <RotateCcw size={18} />

                                Aggiorna referti

                            </Pulsante>

                        </div>

                    )}


                    {/* Riepilogo dei referti */}

                    <section className="referti-riepilogo">

                        <article className="card dashboard-statistica">

                            <div className="dashboard-statistica-icona referti-icona">

                                <FileText size={28} />

                            </div>


                            <strong className="dashboard-statistica-valore">

                                {referti.length}

                            </strong>

                            <span>

                                Referti disponibili

                            </span>

                        </article>


                        <article className="card referti-riservatezza">

                            <div className="dashboard-statistica-icona statistica-completate">

                                <ShieldCheck size={28} />

                            </div>

                            <h3>Accesso riservato</h3>

                            <p>

                                I tuoi documenti sono
                                accessibili esclusivamente
                                agli utenti autorizzati.

                            </p>

                        </article>

                    </section>


                    {/* Ricerca dei referti */}

                    <section className="card referti-filtri">

                        <div className="form-group">

                            <label
                                htmlFor="ricerca-referto"
                                className="form-label"
                            >

                                Cerca un referto

                            </label>


                            <div className="campo-ricerca">

                                <Search
                                    size={20}
                                    aria-hidden="true"
                                />

                                <input
                                    id="ricerca-referto"
                                    type="search"
                                    className="form-control"
                                    placeholder="Nome dell'esame o del medico..."
                                    value={ricerca}
                                    onChange={evento =>
                                        setRicerca(
                                            evento.target.value
                                        )
                                    }
                                />

                            </div>

                        </div>


                        <Pulsante
                            variante="outline"
                            onClick={() => setRicerca("")}
                        >

                            <RotateCcw size={18} />

                            Azzera ricerca

                        </Pulsante>

                    </section>


                    {/* Numero dei risultati */}

                    <p
                        className="referti-risultati"
                        aria-live="polite"
                    >

                        {refertiFiltrati.length}

                        {" "}

                        {refertiFiltrati.length === 1

                            ? "referto trovato"

                            : "referti trovati"}

                    </p>


                    {/* Elenco dei referti */}

                    {refertiFiltrati.length === 0 ? (

                        <section className="card dashboard-appuntamento-vuoto">

                            {referti.length === 0

                                ? <FileText size={48} />

                                : <SearchX size={48} />}


                            <h3>

                                {referti.length === 0

                                    ? "Nessun referto recuperato"

                                    : "Nessun referto trovato"}

                            </h3>


                            <p>

                                {referti.length === 0

                                    ? (
                                        avviso

                                            ? "Verifica gli avvisi riportati sopra."

                                            : "I tuoi referti saranno disponibili dopo il caricamento da parte del medico."
                                    )

                                    : "Prova a modificare i criteri di ricerca."}

                            </p>


                            {ricerca && (

                                <Pulsante
                                    variante="outline"
                                    onClick={() => setRicerca("")}
                                >

                                    Mostra tutti i referti

                                </Pulsante>

                            )}

                        </section>

                    ) : (

                        <div className="griglia-referti">

                            {refertiFiltrati.map(referto => (

                                <article
                                    key={referto.id_referto}
                                    className="card scheda-referto"
                                >

                                    {/* Intestazione del referto */}

                                    <div className="scheda-referto-intestazione">

                                        <div className="scheda-referto-icona">

                                            <FileText size={28} />

                                        </div>


                                        <div className="scheda-referto-titolo">

                                            <span>

                                                Referto
                                                {" #"}
                                                {referto.id_referto}

                                            </span>

                                            <h2>

                                                {referto.nomeEsame}

                                            </h2>

                                        </div>


                                        <span className="referto-formato">

                                            PDF

                                        </span>

                                    </div>


                                    {/* Informazioni del referto */}

                                    <div className="scheda-referto-dati">

                                        <div>

                                            <Stethoscope size={19} />

                                            <span>Medico</span>

                                            <strong>

                                                {referto.nomeMedico}

                                            </strong>

                                        </div>


                                        <div>

                                            <CalendarDays size={19} />

                                            <span>Data esame</span>

                                            <strong>

                                                {
                                                    formattaData(
                                                        referto.dataAppuntamento
                                                    )
                                                }

                                            </strong>

                                        </div>


                                        <div>

                                            <FileCheck size={19} />

                                            <span>Caricato il</span>

                                            <strong>

                                                {
                                                    formattaData(
                                                        referto.data_caricamento
                                                    )
                                                }

                                            </strong>

                                        </div>

                                    </div>


                                    {/* Pulsante di download */}

                                    <Pulsante
                                        intero
                                        disabilitato={
                                            downloadAttivo !== null
                                        }
                                        onClick={() =>
                                            gestisciDownload(referto)
                                        }
                                    >

                                        {downloadAttivo ===
                                            referto.id_prenotazione ? (

                                            <>

                                                <LoaderCircle
                                                    size={20}
                                                    className="caricamento-icona"
                                                />

                                                Download in corso...

                                            </>

                                        ) : (

                                            <>

                                                <Download size={20} />

                                                Scarica referto PDF

                                            </>

                                        )}

                                    </Pulsante>

                                </article>

                            ))}

                        </div>

                    )}

                </>

            )}


            {/* Informazioni sulla riservatezza */}

            <section className="referti-nota">

                <Info
                    size={22}
                    aria-hidden="true"
                />

                <div>

                    <h3>

                        Riservatezza dei documenti

                    </h3>

                    <p>

                        I referti contengono informazioni
                        personali. Conserva i documenti
                        scaricati in un luogo sicuro
                        ed evita di condividerli con
                        persone non autorizzate.

                    </p>

                </div>

            </section>

        </div>

    );
}

export default Referti;
