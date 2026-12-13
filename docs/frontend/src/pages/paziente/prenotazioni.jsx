import {
    useState,
    useEffect,
} from "react";

import { Link } from "react-router-dom";
import {
    CalendarDays,
    CalendarCheck,
    CalendarPlus,
    CalendarX,
    CircleCheck,
    Stethoscope,
    Clock,
    Info,
    RotateCcw,
    TriangleAlert,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import {
    recuperaMiePrenotazioni,
    annullaPrenotazione,
} from "../../services/prenotazioni";

import { recuperaEsami } from "../../services/esami";
import { recuperaMedici } from "../../services/medici";

import {
    formattaData,
    formattaOra,
    dataOraAppuntamento,
    puoAnnullarePrenotazione,
} from "../../utils/formattazione";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";
import StatoPrenotazione from "../../components/statoprenotazione";


function Prenotazioni() {

    const {
        token,
        logout,
    } = useAutenticazione();


    /* Stato dei dati */
    const [prenotazioni, setPrenotazioni] =
        useState([]);
    const [esami, setEsami] =
        useState([]);
    const [medici, setMedici] =
        useState([]);
    const [inCaricamento, setInCaricamento] =
        useState(true);
    const [errore, setErrore] =
        useState("");
    const [avviso, setAvviso] =
        useState("");
    const [successo, setSuccesso] =
        useState("");
    const [tentativo, setTentativo] =
        useState(0);


    /* Filtro delle prenotazioni */
    const [filtro, setFiltro] =
        useState("TUTTE");


    /* Gestione dell'annullamento */
    const [
        prenotazioneDaAnnullare,
        setPrenotazioneDaAnnullare,
    ] = useState(null);
    const [invio, setInvio] =
        useState(false);
    const [erroreAnnullamento, setErroreAnnullamento] =
        useState("");


    /* Recupero dei dati */
    useEffect(() => {

        const controller = new AbortController();
        async function caricaDati() {

            setInCaricamento(true);
            setErrore("");
            setAvviso("");

            try {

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

                setPrenotazioni(
                    risultatoPrenotazioni.value
                );

                setEsami(

                    risultatoEsami.status === "fulfilled"
                        ? risultatoEsami.value
                        : []
                );


                setMedici(

                    risultatoMedici.status === "fulfilled"
                        ? risultatoMedici.value
                        : []
                );

                if (
                    risultatoEsami.status === "rejected" ||
                    risultatoMedici.status === "rejected"
                ) {
                    setAvviso(

                        "Alcune informazioni sugli esami " +
                        "o sui medici non sono disponibili."

                    );
                }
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


    /* Associazione degli esami */
    const nomiEsami = new Map(

        esami.map(esame => [

            esame.id_esame,
            esame.nome,

        ])

    );


    /* Associazione dei medici */
    const nomiMedici = new Map(

        medici.map(medico => [

            medico.id_medico,
            [medico.nome, medico.cognome]
                .filter(Boolean)
                .join(" "),

        ])
    );


    /* Calcolo dei contatori */
    const statistiche = [

        {
            titolo: "Prenotazioni totali",
            valore: prenotazioni.length,
            icona: CalendarDays,
            colore: "totale",
        },

        {
            titolo: "Confermate",
            valore: prenotazioni.filter(
                p => p.stato === "CONFERMATA"
            ).length,
            icona: CalendarCheck,
            colore: "confermate",
        },

        {
            titolo: "Completate",
            valore: prenotazioni.filter(
                p => p.stato === "COMPLETATA"
            ).length,
            icona: CircleCheck,
            colore: "completate",
        },

        {
            titolo: "Annullate",
            valore: prenotazioni.filter(
                p => p.stato === "ANNULLATA"
            ).length,
            icona: CalendarX,
            colore: "annullate",
        },

    ];


    /* Filtro e ordinamento cronologico */
    const prenotazioniFiltrate = prenotazioni

        .filter(prenotazione =>
            filtro === "TUTTE" ||
            prenotazione.stato === filtro
        )

        .sort((a, b) => {

            const dataA = dataOraAppuntamento(
                a.data_appuntamento,
                a.ora_inizio
            );
            const dataB = dataOraAppuntamento(
                b.data_appuntamento,
                b.ora_inizio
            );
            return (
                (dataB?.getTime() ?? 0) -
                (dataA?.getTime() ?? 0)
            );

        });


    /* Apertura della conferma di annullamento */
    function richiediAnnullamento(prenotazione) {

        setErroreAnnullamento("");
        setSuccesso("");
        if (!puoAnnullarePrenotazione(prenotazione)) {

            setErroreAnnullamento(
                "La prenotazione non può più " +
                "essere annullata online."
            );

            return;

        }

        setPrenotazioneDaAnnullare(
            prenotazione
        );

    }


    /* Chiusura della conferma */
    function chiudiAnnullamento() {

        if (invio) {
            return;
        }

        setPrenotazioneDaAnnullare(null);

    }


    /* Conferma definitiva dell'annullamento */
    async function confermaAnnullamento() {

        if (
            !prenotazioneDaAnnullare ||
            invio
        ) {
            return;
        }


        if (
            !puoAnnullarePrenotazione(
                prenotazioneDaAnnullare
            )
        ) {

            setPrenotazioneDaAnnullare(null);
            setErroreAnnullamento(
                "Non è più rispettato il preavviso " +
                "minimo di 48 ore."
            );

            setTentativo(
                precedente => precedente + 1
            );
            return;
        }

        setInvio(true);
        setErroreAnnullamento("");
        setSuccesso("");
        const idPrenotazione =
            prenotazioneDaAnnullare.id_prenotazione;
        try {

            await annullaPrenotazione(

                token,
                idPrenotazione

            );


            setPrenotazioneDaAnnullare(null);
            setSuccesso(
                `La prenotazione n. ${idPrenotazione} ` +
                "è stata annullata correttamente."
            );
        } catch (errore) {

            if (errore.stato === 401) {

                logout();
                return;
            }


            setPrenotazioneDaAnnullare(null);
            setErroreAnnullamento(

                errore.stato === null ||
                errore.stato >= 500
                    ? "Non è stato possibile verificare " +
                      "l'esito dell'annullamento. " +
                      "Controllare lo stato aggiornato."
                    : errore.message
            );

        } finally {

            setInvio(false);
            setTentativo(
                precedente => precedente + 1
            );
        }
    }


    /* Interfaccia della pagina */
    return (

        <div className="dashboard">
            <div className="elenco-prenotazioni-titolo">
                <div className="dashboard-titolo">
                    <h1>Le mie prenotazioni</h1>
                    <p>
                        Consulta e gestisci
                        i tuoi appuntamenti.
                    </p>
                </div>
                <Link
                    to="/paziente/nuova-prenotazione"
                    className="btn btn-primary"
                >
                    <CalendarPlus size={20} />
                    Nuova prenotazione
                </Link>
            </div>


            {/* Messaggio di successo */}
            {successo && (

                <Messaggio
                    tipo="success"
                    onChiudi={() => setSuccesso("")}
                >
                    {successo}
                </Messaggio>

            )}


            {/* Errori di annullamento */}
            {erroreAnnullamento && (

                <Messaggio
                    tipo="danger"
                    onChiudi={() =>
                        setErroreAnnullamento("")
                    }
                >
                    {erroreAnnullamento}
                </Messaggio>
            )}


            {/* Caricamento */}
            {inCaricamento ? (

                <Caricamento
                    messaggio="Caricamento delle prenotazioni..."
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
                    {/* Avviso informazioni incomplete */}
                    {avviso && (
                        <Messaggio tipo="warning">
                            {avviso}
                        </Messaggio>
                    )}


                    {/* Contatori delle prenotazioni */}
                    <section className="dashboard-statistiche">
                        {statistiche.map(statistica => {

                            const Icona = statistica.icona;
                            return (

                                <article
                                    key={statistica.titolo}
                                    className="card dashboard-statistica"
                                >
                                    <div
                                        className={
                                            "dashboard-statistica-icona " +
                                            `statistica-${statistica.colore}`
                                        }
                                    >
                                        <Icona
                                            size={26}
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <strong className="dashboard-statistica-valore">
                                        {statistica.valore}
                                    </strong>
                                    <span>
                                        {statistica.titolo}
                                    </span>
                                </article>
                            );
                        })}
                    </section>


                    {/* Filtro per stato */}
                    <section className="card elenco-prenotazioni-filtri">
                        <div className="form-group">
                            <label
                                htmlFor="filtro-stato"
                                className="form-label"
                            >
                                Filtra per stato
                            </label>
                            <select
                                id="filtro-stato"
                                className="form-control"
                                value={filtro}
                                disabled={invio}
                                onChange={evento =>
                                    setFiltro(
                                        evento.target.value
                                    )
                                }
                            >
                                <option value="TUTTE">
                                    Tutte le prenotazioni
                                </option>
                                <option value="CONFERMATA">
                                    Confermate
                                </option>
                                <option value="COMPLETATA">
                                    Completate
                                </option>
                                <option value="ANNULLATA">
                                    Annullate
                                </option>
                            </select>
                        </div>
                        <p aria-live="polite">
                            {prenotazioniFiltrate.length}
                            {" "}
                            {prenotazioniFiltrate.length === 1
                                ? "prenotazione trovata"
                                : "prenotazioni trovate"}
                        </p>
                    </section>


                    {/* Elenco delle prenotazioni */}
                    {prenotazioniFiltrate.length === 0 ? (

                        <section className="card dashboard-appuntamento-vuoto">
                            <CalendarDays size={48} />
                            <h3>
                                Nessuna prenotazione trovata
                            </h3>
                            <p>
                                {filtro === "TUTTE"
                                    ? "Non hai ancora effettuato prenotazioni."
                                    : "Non ci sono prenotazioni con lo stato selezionato."}
                            </p>
                            {filtro !== "TUTTE" ? (

                                <Pulsante
                                    variante="outline"
                                    onClick={() =>
                                        setFiltro("TUTTE")
                                    }
                                >
                                    Mostra tutte le prenotazioni
                                </Pulsante>
                            ) : (

                                <Link
                                    to="/paziente/nuova-prenotazione"
                                    className="btn btn-primary"
                                >
                                    <CalendarPlus size={18} />
                                    Prenota un esame
                                </Link>
                            )}
                        </section>
                    ) : (

                        <div className="elenco-prenotazioni">
                            {prenotazioniFiltrate.map(prenotazione => {

                                const annullabile =
                                    puoAnnullarePrenotazione(
                                        prenotazione
                                    );
                                return (

                                    <article
                                        key={prenotazione.id_prenotazione}
                                        className="card scheda-prenotazione"
                                    >
                                        <div className="scheda-prenotazione-intestazione">
                                            <span>
                                                Prenotazione
                                                {" #"}
                                                {prenotazione.id_prenotazione}
                                            </span>
                                            <StatoPrenotazione
                                                stato={prenotazione.stato}
                                            />
                                        </div>
                                        <h2>
                                            {
                                                nomiEsami.get(
                                                    prenotazione.id_esame
                                                ) ||
                                                `Esame n. ${prenotazione.id_esame}`
                                            }
                                        </h2>
                                        <div className="scheda-prenotazione-dati">
                                            <div>
                                                <Stethoscope size={20} />
                                                <span>

                                                    {
                                                        nomiMedici.get(
                                                            prenotazione.id_medico
                                                        ) ||
                                                        `Medico n. ${prenotazione.id_medico}`
                                                    }
                                                </span>
                                            </div>
                                            <div>
                                                <CalendarDays size={20} />
                                                <span>
                                                    {
                                                        formattaData(
                                                            prenotazione.data_appuntamento
                                                        )
                                                    }
                                                </span>
                                            </div>
                                            <div>
                                                <Clock size={20} />
                                                <span>
                                                    {
                                                        formattaOra(
                                                            prenotazione.ora_inizio
                                                        )
                                                    }
                                                    {" - "}
                                                    {
                                                        formattaOra(
                                                            prenotazione.ora_fine
                                                        )
                                                    }
                                                </span>
                                            </div>
                                        </div>

                                        {prenotazione.stato === "CONFERMATA" && (
                                            <div className="scheda-prenotazione-azioni">
                                                {annullabile ? (

                                                    <Pulsante
                                                        variante="danger"
                                                        disabilitato={invio}
                                                        onClick={() =>
                                                            richiediAnnullamento(
                                                                prenotazione
                                                            )
                                                        }
                                                    >
                                                        <CalendarX size={18} />
                                                        Annulla prenotazione
                                                    </Pulsante>
                                                ) : (

                                                    <div className="scheda-prenotazione-avviso">
                                                        <Info size={18} />
                                                        <p>
                                                            Prenotazione non
                                                            annullabile online.
                                                            Per informazioni,
                                                            contatta la segreteria.
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {prenotazione.stato === "COMPLETATA" && (

                                            <div className="scheda-prenotazione-azioni">
                                                <Link
                                                    to="/paziente/referti"
                                                    className="btn btn-outline"
                                                >
                                                    Consulta i referti
                                                </Link>
                                            </div>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </>
            )}


            {/* Finestra di conferma annullamento */}
            {prenotazioneDaAnnullare && (

                <div className="annullamento-sfondo">
                    <section
                        className="card annullamento-finestra"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="titolo-annullamento"
                    >
                        <div className="annullamento-icona">
                            <TriangleAlert size={36} />
                        </div>
                        <h2 id="titolo-annullamento">
                            Annullare la prenotazione?
                        </h2>
                        <p>
                            Stai per annullare
                            la prenotazione n.
                            {" "}
                            {
                                prenotazioneDaAnnullare
                                    .id_prenotazione
                            }.
                        </p>
                        <div className="annullamento-riepilogo">
                            <strong>
                                {
                                    nomiEsami.get(
                                        prenotazioneDaAnnullare.id_esame
                                    ) ||
                                    `Esame n. ${prenotazioneDaAnnullare.id_esame}`
                                }
                            </strong>
                            <span>
                                {
                                    formattaData(
                                        prenotazioneDaAnnullare.data_appuntamento
                                    )
                                }
                                {" alle "}
                                {
                                    formattaOra(
                                        prenotazioneDaAnnullare.ora_inizio
                                    )
                                }
                            </span>
                        </div>
                        <Messaggio tipo="warning">
                            L'annullamento è definitivo.
                            Per effettuare nuovamente
                            l'esame dovrai creare una
                            nuova prenotazione.
                        </Messaggio>
                        <div className="annullamento-azioni">
                            <Pulsante
                                variante="outline"
                                disabilitato={invio}
                                onClick={chiudiAnnullamento}
                            >
                                Indietro
                            </Pulsante>
                            <Pulsante
                                variante="danger"
                                disabilitato={invio}
                                onClick={confermaAnnullamento}
                            >
                                {invio
                                    ? "Annullamento in corso..."
                                    : "Conferma annullamento"}
                            </Pulsante>
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}
export default Prenotazioni;
