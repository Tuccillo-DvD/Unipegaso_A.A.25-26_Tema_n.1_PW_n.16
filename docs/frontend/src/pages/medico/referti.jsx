import {
    useState,
    useEffect,
    useRef,
} from "react";

import {
    useSearchParams,
    Link,
} from "react-router-dom";

import {
    FileText,
    FileCheck,
    FileUp,
    Upload,
    Download,
    CalendarDays,
    Clock,
    UserRound,
    Stethoscope,
    ShieldCheck,
    RotateCcw,
    LoaderCircle,
    Search,
    X,
    Info,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import {
    recuperaMiePrenotazioni,
} from "../../services/prenotazioni";

import {
    recuperaMieiPazienti,
} from "../../services/utenti";

import {
    recuperaEsami,
} from "../../services/esami";

import {
    recuperaInfoReferto,
    scaricaReferto,
    caricaReferto,
} from "../../services/referti";

import {
    formattaData,
    formattaOra,
    dataOraAppuntamento,
} from "../../utils/formattazione";

import { scaricaPDF } from "../../utils/download";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";
import StatoPrenotazione from "../../components/statoprenotazione";


/* Dimensione massima del documento */
const DIMENSIONE_MASSIMA = 10 * 1024 * 1024;


/* Formattazione della dimensione del file */
function formattaDimensione(byte) {

    if (byte < 1024) {

        return `${byte} B`;
    }
    if (byte < 1024 * 1024) {

        return `${(byte / 1024).toFixed(1)} KB`;
    }
    return `${(byte / (1024 * 1024)).toFixed(2)} MB`;
}


/* Verifica della conclusione dell'appuntamento */
function appuntamentoTerminato(prenotazione) {

    const fine = dataOraAppuntamento(
        prenotazione.data_appuntamento,
        prenotazione.ora_fine
    );
    return fine !== null && fine <= new Date();
}


/* Validazione preliminare del documento */
async function validaDocumento(file) {

    if (!file) {

        throw new Error(
            "Seleziona un documento PDF."
        );
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {

        throw new Error(
            "Il documento deve avere estensione .pdf."
        );
    }
    if (file.size === 0) {

        throw new Error(
            "Il documento selezionato è vuoto."
        );
    }
    if (file.size > DIMENSIONE_MASSIMA) {

        throw new Error(
            "Il documento supera la dimensione massima di 10 MB."
        );
    }
    const firma = await file.slice(0, 5).text();
    if (firma !== "%PDF-") {

        throw new Error(
            "Il contenuto del documento non è un PDF valido."
        );
    }
}


/* Pagina di gestione dei referti */
function Referti() {

    const {
        token,
        logout,
    } = useAutenticazione();
    const [parametri, setParametri] =
        useSearchParams();
    const idSelezionato =
        parametri.get("id_prenotazione") || "";
    const inputFile = useRef(null);


    /* Dati recuperati dal backend */
    const [prenotazioni, setPrenotazioni] =
        useState([]);
    const [pazienti, setPazienti] =
        useState([]);
    const [esami, setEsami] =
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


    /* Filtri di ricerca */
    const [ricerca, setRicerca] =
        useState("");
    const [filtroStato, setFiltroStato] =
        useState("TUTTE");


    /* Stato del documento */
    const [documento, setDocumento] =
        useState(null);
    const [conferma, setConferma] =
        useState(false);
    const [erroreFile, setErroreFile] =
        useState("");


    /* Stato del referto esistente */
    const [referto, setReferto] =
        useState(null);
    const [caricamentoInfo, setCaricamentoInfo] =
        useState(false);
    const [erroreInfo, setErroreInfo] =
        useState("");


    /* Stato delle operazioni */
    const [operazione, setOperazione] =
        useState("");
    const [erroreOperazione, setErroreOperazione] =
        useState("");
    const [successo, setSuccesso] =
        useState("");
    const occupato = operazione !== "";


    /* Recupero delle informazioni iniziali */
    useEffect(() => {

        const controller = new AbortController();
        async function caricaDati() {

            setInCaricamento(true);
            setErrore("");
            setAvviso("");
            try {

                const [
                    risultatoPrenotazioni,
                    risultatoPazienti,
                    risultatoEsami,
                ] = await Promise.allSettled([

                    recuperaMiePrenotazioni(
                        token,
                        controller.signal
                    ),
                    recuperaMieiPazienti(
                        token,
                        controller.signal
                    ),
                    recuperaEsami(
                        controller.signal
                    ),
                ]);
                if (controller.signal.aborted) {

                    return;
                }
                const sessioneNonValida = [

                    risultatoPrenotazioni,
                    risultatoPazienti,
                ].some(

                    risultato =>
                        risultato.status === "rejected" &&
                        risultato.reason?.stato === 401
                );
                if (sessioneNonValida) {

                    logout();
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
                setPazienti(

                    risultatoPazienti.status === "fulfilled"
                        ? risultatoPazienti.value
                        : []
                );
                setEsami(

                    risultatoEsami.status === "fulfilled"
                        ? risultatoEsami.value
                        : []
                );
                if (

                    risultatoPazienti.status === "rejected" ||
                    risultatoEsami.status === "rejected"
                ) {

                    setAvviso(

                        "Alcune informazioni sui pazienti " +
                        "o sugli esami non sono disponibili."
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


    /* Associazione dei nominativi dei pazienti */
    const nomiPazienti = new Map(
        pazienti.map(paziente => [
            paziente.id_paziente,
            `${paziente.nome} ${paziente.cognome}`,
        ])
);


/* Associazione dei nomi degli esami */
    const nomiEsami = new Map(
        esami.map(esame => [
            esame.id_esame,
            esame.nome,
    ])
);


/* Preparazione delle prenotazioni */
    const prenotazioniGestibili = prenotazioni
        .filter(prenotazione =>
            prenotazione.stato === "CONFERMATA" ||
            prenotazione.stato === "COMPLETATA"
    )

        .map(prenotazione => ({

            ...prenotazione,

            nomePaziente:

                nomiPazienti.get(
                    prenotazione.id_paziente
                ) ||

                `Paziente n. ${prenotazione.id_paziente}`,

            nomeEsame:
                nomiEsami.get(
                    prenotazione.id_esame
                ) ||
                `Esame n. ${prenotazione.id_esame}`,
        }))

        .sort((a, b) => {

            const dataA =
                `${a.data_appuntamento}T${a.ora_inizio}`;
            const dataB =
                `${b.data_appuntamento}T${b.ora_inizio}`;
            return dataB.localeCompare(dataA);
    });


    /* Individuazione della prenotazione selezionata */
    const prenotazioneSelezionata =
        prenotazioniGestibili.find(

            prenotazione =>
                String(prenotazione.id_prenotazione) ===
                    idSelezionato
        ) || null;
    const statoSelezionato =
        prenotazioneSelezionata?.stato;
    const idPrenotazione =
        prenotazioneSelezionata?.id_prenotazione;


    /* Recupero delle informazioni del referto esistente */
    useEffect(() => {

        setReferto(null);
        setErroreInfo("");
        setCaricamentoInfo(false);
        if (

            idPrenotazione == null ||
            statoSelezionato !== "COMPLETATA"
        ) {

            return;
        }
        const controller = new AbortController();
        async function caricaInformazioni() {

            setCaricamentoInfo(true);
            try {

                const dati =
                    await recuperaInfoReferto(

                        token,
                        idPrenotazione,
                        controller.signal
                    );
                if (!controller.signal.aborted) {

                    setReferto(dati);
                }
            } catch (errore) {

                if (controller.signal.aborted) {
                    return;
                }
                if (errore.stato === 401) {

                    logout();
                    return;
                }
                setErroreInfo(

                    errore.stato === 404
                        ? "Il referto non è disponibile."
                        : errore.message
                );
            } finally {

                if (!controller.signal.aborted) {

                    setCaricamentoInfo(false);
                }
            }
        }
        caricaInformazioni();
        return () => controller.abort();
    }, [

        token,
        logout,
        idPrenotazione,
        statoSelezionato,
        tentativo,
    ]);


    /* Azzeramento del documento al cambio di prenotazione */
    useEffect(() => {

        setDocumento(null);
        setConferma(false);
        setErroreFile("");
        setErroreOperazione("");
        setSuccesso("");
        if (inputFile.current) {

            inputFile.current.value = "";
        }
    }, [idSelezionato]);


    /* Statistiche */
    const prestazioniDaRefertare =
        prenotazioniGestibili.filter(

            prenotazione =>
                prenotazione.stato === "CONFERMATA" &&
                appuntamentoTerminato(prenotazione)
        ).length;
    const prestazioniCompletate =
        prenotazioniGestibili.filter(

            prenotazione =>
                prenotazione.stato === "COMPLETATA"
        ).length;


    /* Applicazione dei filtri */
    const testoRicerca =
        ricerca.trim().toLowerCase();
    const prenotazioniFiltrate =
        prenotazioniGestibili.filter(prenotazione => {

            const corrispondeRicerca =
                prenotazione.nomePaziente
                    .toLowerCase()
                    .includes(testoRicerca)
                ||
                prenotazione.nomeEsame
                    .toLowerCase()
                    .includes(testoRicerca)
                ||
                String(prenotazione.id_prenotazione)
                    .includes(testoRicerca);
            const corrispondeStato =
                filtroStato === "TUTTE"
                ||
                (
                    filtroStato === "DA_REFERTARE" &&
                    prenotazione.stato === "CONFERMATA" &&
                    appuntamentoTerminato(prenotazione)
                )
                ||
                (
                    filtroStato === "COMPLETATA" &&
                    prenotazione.stato === "COMPLETATA"
                )
                ||
                (
                    filtroStato === "FUTURE" &&
                    prenotazione.stato === "CONFERMATA" &&
                    !appuntamentoTerminato(prenotazione)
                );
            return (
                corrispondeRicerca &&
                corrispondeStato
            );
        });


    /* Mantiene visibile la prenotazione selezionata */
    const opzioniPrenotazioni =
        prenotazioneSelezionata &&
        !prenotazioniFiltrate.some(

            p => p.id_prenotazione === idPrenotazione
        )
            ? [
                prenotazioneSelezionata,
                ...prenotazioniFiltrate,
            ]
            : prenotazioniFiltrate;


    /* Possibilità di caricare il referto */
    const puoCaricare =
        prenotazioneSelezionata !== null &&
        prenotazioneSelezionata.stato === "CONFERMATA" &&
        appuntamentoTerminato(
            prenotazioneSelezionata
        );


    /* Selezione della prenotazione */
    function selezionaPrenotazione(id) {

        if (occupato) {
            return;
        }
        setReferto(null);
        setErroreInfo("");
        setParametri(

            id
                ? { id_prenotazione: id }
                : {},
            { replace: true }
        );
    }


    /* Rimozione del documento selezionato */
    function rimuoviDocumento() {

        setDocumento(null);
        setConferma(false);
        setErroreFile("");
        if (inputFile.current) {

            inputFile.current.value = "";
        }
    }


    /* Selezione e validazione del file */
    async function selezionaDocumento(evento) {

        const file = evento.target.files?.[0];
        setDocumento(null);
        setConferma(false);
        setErroreFile("");
        setErroreOperazione("");
        setSuccesso("");
        if (!file) {
            return;
        }
        setOperazione("validazione");
        try {

            await validaDocumento(file);
            setDocumento(file);
        } catch (errore) {

            setErroreFile(errore.message);
            if (inputFile.current) {

                inputFile.current.value = "";
            }
        } finally {

            setOperazione("");
        }
    }


    /* Caricamento del referto */
    async function gestisciCaricamento(evento) {

        evento.preventDefault();
        if (occupato) {
            return;
        }
        setErroreOperazione("");
        setSuccesso("");
        if (

            !prenotazioneSelezionata ||
            prenotazioneSelezionata.stato !== "CONFERMATA" ||
            !appuntamentoTerminato(
                prenotazioneSelezionata
            )
        ) {

            setErroreOperazione(
                "La prenotazione non è disponibile " +
                "per il caricamento del referto."
            );
            return;
        }
        if (!documento || !conferma) {

            setErroreOperazione(

                "Seleziona il documento e conferma " +
                "l'associazione con il paziente."
            );
            return;
        }
        setOperazione("caricamento");
        try {

            await validaDocumento(documento);
            const risultato =
                await caricaReferto(

                    token,
                    idPrenotazione,
                    documento
                );
            setReferto(risultato);
            rimuoviDocumento();
            setSuccesso(

                "Referto caricato correttamente. " +
                "La prestazione è stata completata."
            );
            setTentativo(
                precedente => precedente + 1
            );
        } catch (errore) {

            if (errore.stato === 401) {

                logout();
                return;
            }
            if (errore.stato === 409) {

                setErroreOperazione(

                    "Esiste già un referto per questa " +
                    "prenotazione. Le informazioni " +
                    "saranno aggiornate."
                );
                setTentativo(
                    precedente => precedente + 1
                );
            } else if (

                errore.stato === 404 ||
                errore.stato === 400
            ) {

                setErroreOperazione(errore.message);
                setTentativo(
                    precedente => precedente + 1
                );
            } else if (

                errore.stato == null ||
                errore.stato >= 500
            ) {

                setErroreOperazione(

                    "Non è stato possibile confermare " +
                    "l'esito del caricamento. Verifica " +
                    "lo stato della prenotazione prima " +
                    "di riprovare."
                );
                setTentativo(
                    precedente => precedente + 1
                );
            } else {

                setErroreOperazione(errore.message);
            }
        } finally {

            setOperazione("");
        }
    }


    /* Download del referto */
    async function gestisciDownload() {

        if (occupato || !referto) {
            return;
        }
        setOperazione("download");
        setErroreOperazione("");
        try {

            const pdf =
                await scaricaReferto(

                    token,
                    idPrenotazione
                );
            await scaricaPDF(

                pdf,
                `referto_${referto.id_referto}.pdf`
            );
        } catch (errore) {

            if (errore.stato === 401) {

                logout();
                return;
            }
            setErroreOperazione(errore.message);
        } finally {

            setOperazione("");
        }
    }


    /* Interfaccia della pagina */
    return (

        <div className="dashboard">
            <div className="appuntamenti-intestazione">
                <div className="dashboard-titolo">
                    <h1>Gestione referti</h1>
                    <p>
                        Carica e consulta i referti
                        delle prestazioni diagnostiche.
                    </p>
                </div>
                <Pulsante
                    variante="outline"
                    disabilitato={
                        inCaricamento || occupato
                    }
                    onClick={() =>
                        setTentativo(
                            precedente => precedente + 1
                        )
                    }
                >
                    <RotateCcw size={18} />
                    Aggiorna
                </Pulsante>
            </div>


            {/* Messaggi relativi alle operazioni */}
            {successo && (

                <Messaggio
                    tipo="success"
                    onChiudi={() => setSuccesso("")}
                >
                    {successo}
                </Messaggio>
            )}
            {erroreOperazione && (

                <Messaggio
                    tipo="danger"
                    onChiudi={() =>
                        setErroreOperazione("")
                    }
                >
                    {erroreOperazione}
                </Messaggio>
            )}


            {/* Caricamento della pagina */}
            {inCaricamento ? (

                <Caricamento
                    messaggio="Caricamento delle prestazioni..."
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
                    {avviso && (

                        <Messaggio tipo="warning">
                            {avviso}
                        </Messaggio>
                    )}


                    {/* Statistiche */}
                    <section className="referti-riepilogo">
                        <article className="card dashboard-statistica">
                            <div className="dashboard-statistica-icona referti-da-caricare">
                                <FileUp size={28} />
                            </div>
                            <strong className="dashboard-statistica-valore">
                                {prestazioniDaRefertare}
                            </strong>
                            <span>
                                Prestazioni da refertare
                            </span>
                        </article>
                        <article className="card dashboard-statistica">
                            <div className="dashboard-statistica-icona statistica-completate">
                                <FileCheck size={28} />
                            </div>
                            <strong className="dashboard-statistica-valore">
                                {prestazioniCompletate}
                            </strong>
                            <span>
                                Prestazioni completate
                            </span>
                        </article>
                    </section>


                    {/* Ricerca e selezione */}
                    <section className="card referti-medico-selezione">
                        <div className="dashboard-sezione-titolo">
                            <h2>Seleziona prenotazione</h2>
                            <Search size={24} />
                        </div>
                        <div className="referti-medico-filtri">
                            <div className="form-group">
                                <label
                                    htmlFor="ricerca-referto-medico"
                                    className="form-label"
                                >
                                    Cerca prenotazione
                                </label>
                                <input
                                    id="ricerca-referto-medico"
                                    type="search"
                                    className="form-control"
                                    placeholder="Paziente, esame o ID..."
                                    value={ricerca}
                                    disabled={occupato}
                                    onChange={evento =>
                                        setRicerca(
                                            evento.target.value
                                        )
                                    }
                                />
                            </div>
                            <div className="form-group">
                                <label
                                    htmlFor="stato-referti-medico"
                                    className="form-label"
                                >
                                    Stato
                                </label>
                                <select
                                    id="stato-referti-medico"
                                    className="form-control"
                                    value={filtroStato}
                                    disabled={occupato}
                                    onChange={evento =>
                                        setFiltroStato(
                                            evento.target.value
                                        )
                                    }
                                >
                                    <option value="TUTTE">
                                        Tutte
                                    </option>
                                    <option value="DA_REFERTARE">
                                        Da refertare
                                    </option>
                                    <option value="COMPLETATA">
                                        Completate
                                    </option>
                                    <option value="FUTURE">
                                        Non ancora terminate
                                    </option>
                                </select>
                            </div>
                        </div>
                        <div className="form-group">
                            <label
                                htmlFor="prenotazione-referto"
                                className="form-label"
                            >
                                Prenotazione
                            </label>
                            <select
                                id="prenotazione-referto"
                                className="form-control"
                                value={
                                    prenotazioneSelezionata

                                        ? idSelezionato
                                        : ""
                                }
                                disabled={occupato}
                                onChange={evento =>
                                    selezionaPrenotazione(
                                        evento.target.value
                                    )
                                }
                            >
                                <option value="">
                                    Seleziona una prenotazione
                                </option>
                                {opzioniPrenotazioni.map(
                                    prenotazione => (

                                        <option
                                            key={
                                                prenotazione.id_prenotazione
                                            }
                                            value={
                                                prenotazione.id_prenotazione
                                            }
                                        >
                                            #{prenotazione.id_prenotazione}

                                            {" - "}

                                            {prenotazione.nomePaziente}

                                            {" - "}

                                            {prenotazione.nomeEsame}

                                            {" - "}

                                            {
                                                formattaData(
                                                    prenotazione.data_appuntamento
                                                )
                                            }
                                            {" - "}
                                            {
                                                formattaOra(
                                                    prenotazione.ora_inizio
                                                )
                                            }
                                        </option>
                                    )
                                )}
                            </select>
                        </div>
                        <p className="text-muted">
                            {prenotazioniFiltrate.length}
                            {" "}
                            prenotazioni corrispondenti ai filtri.
                        </p>
                        <Pulsante
                            variante="outline"
                            disabilitato={occupato}
                            onClick={() => {

                                setRicerca("");
                                setFiltroStato("TUTTE");
                            }}
                        >
                            <RotateCcw size={18} />
                            Azzera filtri
                        </Pulsante>
                    </section>


                    {/* Prenotazione non disponibile */}
                    {idSelezionato &&
                        !prenotazioneSelezionata && (

                            <Messaggio tipo="warning">
                                La prenotazione richiesta non è
                                disponibile per la gestione dei referti.
                            </Messaggio>
                        )}


                    {/* Dettaglio della prenotazione */}
                    {prenotazioneSelezionata ? (
                        <>
                            <section className="card">
                                <div className="dashboard-sezione-titolo">
                                    <h2>Dettaglio prestazione</h2>
                                    <StatoPrenotazione
                                        stato={
                                            prenotazioneSelezionata.stato
                                        }
                                    />
                                </div>
                                <div className="referti-medico-dati">
                                    <div>
                                        <FileText size={20} />
                                        <span>Prenotazione</span>
                                        <strong>
                                            #{idPrenotazione}
                                        </strong>
                                    </div>
                                    <div>
                                        <UserRound size={20} />
                                        <span>Paziente</span>
                                        <strong>
                                            {
                                                prenotazioneSelezionata.nomePaziente
                                            }
                                        </strong>
                                    </div>
                                    <div>
                                        <Stethoscope size={20} />
                                        <span>Esame</span>
                                        <strong>
                                            {
                                                prenotazioneSelezionata.nomeEsame
                                            }
                                        </strong>
                                    </div>
                                    <div>
                                        <CalendarDays size={20} />
                                        <span>Data</span>
                                        <strong>
                                            {
                                                formattaData(
                                                    prenotazioneSelezionata.data_appuntamento
                                                )
                                            }
                                        </strong>
                                    </div>
                                    <div>
                                        <Clock size={20} />
                                        <span>Orario</span>
                                        <strong>
                                            {
                                                formattaOra(
                                                    prenotazioneSelezionata.ora_inizio
                                                )
                                            }
                                            {" - "}
                                            {
                                                formattaOra(
                                                    prenotazioneSelezionata.ora_fine
                                                )
                                            }
                                        </strong>
                                    </div>
                                </div>
                            </section>


                            {/* Caricamento di un nuovo referto */}
                            {puoCaricare ? (

                                <form
                                    className="card referti-medico-modulo"
                                    onSubmit={gestisciCaricamento}
                                >
                                    <div className="dashboard-sezione-titolo">
                                        <h2>Carica referto PDF</h2>
                                        <FileUp size={24} />
                                    </div>
                                    <div className="referti-zona-caricamento">
                                        <Upload
                                            size={44}
                                            strokeWidth={1.5}
                                        />
                                        <h3>
                                            Seleziona un documento PDF
                                        </h3>
                                        <p>
                                            Dimensione massima: 10 MB.
                                        </p>
                                        <input
                                            ref={inputFile}
                                            type="file"
                                            accept=".pdf,application/pdf"
                                            aria-label="Seleziona documento PDF"
                                            disabled={occupato}
                                            onChange={selezionaDocumento}
                                            className="referti-input-file"
                                        />
                                    </div>
                                    {erroreFile && (
                                        <Messaggio tipo="danger">
                                            {erroreFile}
                                        </Messaggio>
                                    )}
                                    {documento && (

                                        <div className="referti-documento">
                                            <FileText size={32} />
                                            <div>
                                                <strong>
                                                    {documento.name}
                                                </strong>
                                                <span>
                                                    {
                                                        formattaDimensione(
                                                            documento.size
                                                        )
                                                    }
                                                </span>
                                            </div>
                                            <Pulsante
                                                variante="outline"
                                                disabilitato={occupato}
                                                aria-label="Rimuovi documento"
                                                onClick={rimuoviDocumento}
                                            >
                                                <X size={18} />
                                            </Pulsante>
                                        </div>
                                    )}
                                    <label className="referti-conferma">
                                        <input
                                            type="checkbox"
                                            checked={conferma}
                                            disabled={
                                                occupato || !documento
                                            }
                                            onChange={evento =>
                                                setConferma(
                                                    evento.target.checked
                                                )
                                            }
                                        />
                                        <span>
                                            Confermato che il documento
                                            appartiene al paziente
                                            selezionato e alla
                                            prestazione indicata.
                                        </span>
                                    </label>
                                    <Messaggio tipo="info">
                                        Il caricamento del documento
                                        completerà la prestazione.
                                        Il referto sarà disponibile
                                        nell'area riservata del paziente
                                        e non potrà essere sostituito
                                        attraverso questa applicazione.
                                    </Messaggio>
                                    <Pulsante
                                        tipo="submit"
                                        intero
                                        disabilitato={

                                            occupato ||
                                            !documento ||
                                            !conferma
                                        }
                                    >
                                        {operazione === "caricamento" ? (
                                            <>
                                                <LoaderCircle
                                                    size={20}
                                                    className="caricamento-icona"
                                                />
                                                Caricamento in corso...
                                            </>
                                        ) : (
                                            <>
                                                <Upload size={20} />
                                                Carica referto
                                            </>
                                        )}
                                    </Pulsante>
                                </form>
                            ) : statoSelezionato === "COMPLETATA" ? (

                                <section className="card referti-medico-modulo">
                                    <div className="dashboard-sezione-titolo">
                                        <h2>Referto della prestazione</h2>
                                        <FileCheck size={24} />
                                    </div>
                                    {caricamentoInfo ? (

                                        <Caricamento
                                            messaggio="Recupero del referto..."
                                        />
                                    ) : erroreInfo ? (
                                        <>
                                            <Messaggio tipo="danger">
                                                {erroreInfo}
                                            </Messaggio>
                                            <Pulsante
                                                variante="outline"
                                                disabilitato={occupato}
                                                onClick={() =>
                                                    setTentativo(
                                                        precedente =>
                                                            precedente + 1
                                                    )
                                                }
                                            >
                                                <RotateCcw size={18} />
                                                Riprova
                                            </Pulsante>
                                        </>
                                    ) : referto &&
                                        referto.id_prenotazione ===
                                            idPrenotazione ? (
                                        <>
                                            <div className="referti-documento">
                                                <FileCheck size={34} />
                                                <div>
                                                    <strong>
                                                        {referto.nome_file}
                                                    </strong>
                                                    <span>
                                                        Referto #{referto.id_referto}
                                                    </span>
                                                    <span>
                                                        Caricato il
                                                        {" "}
                                                        {
                                                            formattaData(
                                                                referto.data_caricamento
                                                            )
                                                        }
                                                    </span>
                                                </div>
                                            </div>
                                            <Pulsante
                                                intero
                                                disabilitato={occupato}
                                                onClick={gestisciDownload}
                                            >
                                                {operazione === "download" ? (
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
                                        </>
                                    ) : (

                                        <Caricamento
                                            messaggio="Preparazione delle informazioni..."
                                        />
                                    )}
                                </section>
                            ) : (

                                <Messaggio tipo="info">
                                    Il caricamento del referto
                                    sarà disponibile dopo l'orario
                                    previsto di conclusione
                                    dell'appuntamento.
                                    Premi Aggiorna per verificare
                                    nuovamente la disponibilità.
                                </Messaggio>
                            )}
                        </>
                    ) : (

                        <section className="card dashboard-appuntamento-vuoto">
                            <FileText size={48} />
                            <h3>
                                Nessuna prenotazione selezionata
                            </h3>
                            <p>
                                Seleziona una prenotazione
                                per caricare o consultare
                                il relativo referto.
                            </p>
                            <Link
                                to="/medico/appuntamenti"
                                className="btn btn-outline"
                            >
                                <CalendarDays size={18} />
                                Consulta appuntamenti
                            </Link>
                        </section>
                    )}
                </>
            )}


            {/* Informazioni sulla sicurezza */}
            <section className="referti-nota">
                <ShieldCheck size={26} />
                <div>
                    <h3>
                        Sicurezza e riservatezza
                    </h3>
                    <p>
                        Prima di caricare un referto,
                        verifica attentamente il nominativo
                        del paziente e la prestazione associata.
                        I documenti devono essere consultati
                        esclusivamente per finalità autorizzate.
                    </p>
                </div>
            </section>
        </div>
    );
}

export default Referti;