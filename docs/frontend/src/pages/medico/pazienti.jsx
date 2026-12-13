import {
    useState,
    useEffect,
} from "react";

import { Link } from "react-router-dom";

import {
    Users,
    UserRound,
    CalendarDays,
    CalendarCheck,
    History,
    Search,
    SearchX,
    FileText,
    Clock,
    ShieldCheck,
    ArrowRight,
    RotateCcw,
    X,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";

import {
    recuperaMieiPazienti,
    recuperaDettaglioPaziente,
} from "../../services/utenti";

import {
    formattaData,
    formattaOra,
} from "../../utils/formattazione";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";
import StatoPrenotazione from "../../components/statoprenotazione";


/* Generazione delle iniziali del paziente */
function generaIniziali(paziente) {

    return (

        (paziente.nome?.charAt(0) || "") +
        (paziente.cognome?.charAt(0) || "")
    ).toUpperCase();
}


/* Scheda della singola prenotazione */
function SchedaAppuntamento({ prenotazione }) {

    return (

        <article className="paziente-appuntamento">
            <div className="paziente-appuntamento-titolo">
                <div>
                    <span className="text-muted">
                        Prenotazione
                        {" #"}
                        {prenotazione.id_prenotazione}
                    </span>
                    <h3>
                        {prenotazione.nome_esame ||
                            `Esame n. ${prenotazione.id_esame}`}
                    </h3>
                </div>
                <StatoPrenotazione
                    stato={prenotazione.stato}
                />
            </div>
            <div className="paziente-appuntamento-info">
                <div>
                    <CalendarDays size={18} />
                    <span>
                        {
                            formattaData(
                                prenotazione.data_appuntamento
                            )
                        }
                    </span>
                </div>
                <div>
                    <Clock size={18} />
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

            {(
                prenotazione.stato === "CONFERMATA" ||
                prenotazione.stato === "COMPLETATA"
            ) && (
                <Link
                    to={
                        "/medico/referti" +
                        `?id_prenotazione=${prenotazione.id_prenotazione}`
                    }
                    className="btn btn-outline"
                >
                    <FileText size={18} />
                    {prenotazione.stato === "COMPLETATA"
                        ? "Consulta referto"
                        : "Gestisci referto"}
                </Link>
            )}
        </article>
    );
}


/* Pagina dei pazienti associati al medico */
function Pazienti() {

    const {
        token,
        logout,
    } = useAutenticazione();

    /* Stato dell'elenco dei pazienti */
    const [pazienti, setPazienti] =
        useState([]);
    const [inCaricamento, setInCaricamento] =
        useState(true);
    const [errore, setErrore] =
        useState("");
    const [tentativo, setTentativo] =
        useState(0);

    /* Ricerca dei pazienti */
    const [ricerca, setRicerca] =
        useState("");

    /* Selezione del paziente */
    const [
        idPazienteSelezionato,
        setIdPazienteSelezionato,
    ] = useState(null);

    /* Stato del dettaglio */
    const [dettaglio, setDettaglio] =
        useState(null);
    const [caricamentoDettaglio, setCaricamentoDettaglio] =
        useState(false);
    const [erroreDettaglio, setErroreDettaglio] =
        useState("");
    const [tentativoDettaglio, setTentativoDettaglio] =
        useState(0);

    /* Recupero dell'elenco dei pazienti */
    useEffect(() => {

        const controller = new AbortController();
        async function caricaPazienti() {

            setInCaricamento(true);
            setErrore("");
            try {

                const dati =
                    await recuperaMieiPazienti(

                        token,
                        controller.signal
                    );

                if (controller.signal.aborted) {
                    return;
                }

                setPazienti(dati);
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

        caricaPazienti();
        return () => controller.abort();
    }, [token, logout, tentativo]);


    /* Recupero del dettaglio del paziente */
    useEffect(() => {

        if (idPazienteSelezionato === null) {
            return;
        }

        const controller = new AbortController();
        async function caricaDettaglio() {

            setCaricamentoDettaglio(true);
            setErroreDettaglio("");
            setDettaglio(null);
            try {

                const dati =
                    await recuperaDettaglioPaziente(

                        token,
                        idPazienteSelezionato,
                        controller.signal
                    );

                if (controller.signal.aborted) {
                    return;
                }

                setDettaglio(dati);
            } catch (errore) {

                if (controller.signal.aborted) {
                    return;
                }

                if (errore.stato === 401) {

                    logout();
                    return;
                }

                setErroreDettaglio(

                    errore.stato === 404
                        ? "Il paziente richiesto non è disponibile."
                        : errore.message
                );
            } finally {

                if (!controller.signal.aborted) {

                    setCaricamentoDettaglio(false);
                }
            }
        }

        caricaDettaglio();
        return () => controller.abort();
    }, [

        token,
        logout,
        idPazienteSelezionato,
        tentativoDettaglio,
    ]);


    /* Ricerca e ordinamento dei pazienti */
    const testoRicerca =
        ricerca.trim().toLowerCase();
    const pazientiFiltrati = pazienti
        .filter(paziente => {

            const nominativo =
                `${paziente.nome} ${paziente.cognome}`
                    .toLowerCase();
            const nominativoInverso =
                `${paziente.cognome} ${paziente.nome}`
                    .toLowerCase();
            return (

                nominativo.includes(testoRicerca) ||
                nominativoInverso.includes(testoRicerca)
            );
        })

        .sort((a, b) => {

            return (

                a.cognome.localeCompare(
                    b.cognome,
                    "it"
                )
                ||
                a.nome.localeCompare(
                    b.nome,
                    "it"
                )
            );
        });


    /* Selezione del paziente */
    function selezionaPaziente(idPaziente) {

        if (idPaziente === idPazienteSelezionato) {
            return;
        }
        setDettaglio(null);
        setErroreDettaglio("");
        setCaricamentoDettaglio(true);
        setIdPazienteSelezionato(idPaziente);
    }


    /* Chiusura del dettaglio */
    function chiudiDettaglio() {

        setIdPazienteSelezionato(null);
        setDettaglio(null);
        setErroreDettaglio("");
        setCaricamentoDettaglio(false);
    }


    /* Aggiornamento dell'elenco */
    function aggiornaPazienti() {

        chiudiDettaglio();
        setTentativo(
            precedente => precedente + 1
        );
    }


    /* Prenotazioni del paziente selezionato */
    const prenotazioniAttive =
        dettaglio?.prenotazioni_attive ?? [];
    const prenotazioniPassate =
        dettaglio?.prenotazioni_passate ?? [];

    /* Interfaccia della pagina */
    return (

        <div className="dashboard">
            <div className="appuntamenti-intestazione">
                <div className="dashboard-titolo">
                    <h1>I miei pazienti</h1>
                    <p>
                        Consulta i pazienti associati
                        alla tua attività diagnostica.
                    </p>
                </div>
                <Pulsante
                    variante="outline"
                    disabilitato={inCaricamento}
                    onClick={aggiornaPazienti}
                >
                    <RotateCcw size={18} />
                    Aggiorna
                </Pulsante>
            </div>

            {/* Caricamento dell'elenco */}
            {inCaricamento ? (

                <Caricamento
                    messaggio="Caricamento dei pazienti..."
                />
            ) : errore ? (

                <div className="dashboard-errore">
                    <Messaggio tipo="danger">
                        {errore}
                    </Messaggio>
                    <Pulsante
                        variante="outline"
                        onClick={aggiornaPazienti}
                    >
                        <RotateCcw size={18} />
                        Riprova
                    </Pulsante>
                </div>
            ) : (
                <>
                    {/* Riepilogo dei pazienti */}
                    <section className="card pazienti-riepilogo">
                        <div className="dashboard-statistica-icona statistica-pazienti">
                            <Users size={30} />
                        </div>
                        <div>
                            <strong className="dashboard-statistica-valore">
                                {pazienti.length}
                            </strong>
                            <p>Pazienti associati</p>
                        </div>
                    </section>

                    {/* Ricerca dei pazienti */}
                    <section className="card pazienti-filtri">
                        <div className="form-group">
                            <label
                                htmlFor="ricerca-pazienti"
                                className="form-label"
                            >
                                Cerca paziente
                            </label>
                            <div className="campo-ricerca">
                                <Search
                                    size={20}
                                    aria-hidden="true"
                                />
                                <input
                                    id="ricerca-pazienti"
                                    type="search"
                                    className="form-control"
                                    placeholder="Nome o cognome..."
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
                            disabilitato={!ricerca}
                            onClick={() => setRicerca("")}
                        >
                            <RotateCcw size={18} />
                            Azzera ricerca
                        </Pulsante>
                    </section>


                    {/* Numero dei risultati */}
                    <p
                        className="pazienti-risultati"
                        aria-live="polite"
                    >
                        {pazientiFiltrati.length}
                        {" "}
                        {pazientiFiltrati.length === 1
                            ? "paziente trovato"
                            : "pazienti trovati"}
                    </p>


                    {/* Elenco dei pazienti */}
                    {pazientiFiltrati.length === 0 ? (

                        <section className="card dashboard-appuntamento-vuoto">
                            {pazienti.length === 0
                                ? <Users size={48} />
                                : <SearchX size={48} />}
                            <h3>
                                Nessun paziente trovato
                            </h3>
                            <p>
                                {pazienti.length === 0
                                    ? "Non risultano pazienti associati alla tua attività."
                                    : "Prova a modificare il nominativo ricercato."}
                            </p>
                        </section>
                    ) : (
                        <div className="griglia-pazienti">
                            {pazientiFiltrati.map(paziente => (

                                <article
                                    key={paziente.id_paziente}
                                    className={
                                        "card scheda-paziente" +
                                        (
                                            idPazienteSelezionato ===
                                                paziente.id_paziente
                                                ? " scheda-paziente-selezionata"
                                                : ""
                                        )
                                    }
                                >
                                    <div className="scheda-paziente-avatar">
                                        {generaIniziali(paziente)}
                                    </div>
                                    <div className="scheda-paziente-identita">
                                        <h2>
                                            {paziente.nome}
                                            {" "}
                                            {paziente.cognome}
                                        </h2>
                                        <span>
                                            Paziente
                                            {" #"}
                                            {paziente.id_paziente}
                                        </span>
                                    </div>
                                    <div className="scheda-paziente-nascita">
                                        <CalendarDays size={18} />
                                        <div>
                                            <span>Data di nascita</span>
                                            <strong>
                                                {
                                                    formattaData(
                                                        paziente.data_nascita
                                                    )
                                                }
                                            </strong>
                                        </div>
                                    </div>
                                    <Pulsante
                                        variante={
                                            idPazienteSelezionato ===
                                                paziente.id_paziente
                                                ? "primary"
                                                : "outline"
                                        }
                                        intero
                                        aria-expanded={
                                            idPazienteSelezionato ===
                                                paziente.id_paziente
                                        }
                                        onClick={() =>
                                            selezionaPaziente(
                                                paziente.id_paziente
                                            )
                                        }
                                    >
                                        <UserRound size={18} />
                                        Visualizza dettaglio
                                        <ArrowRight size={17} />
                                    </Pulsante>
                                </article>
                            ))}
                        </div>
                    )}


                    {/* Dettaglio del paziente */}
                    {idPazienteSelezionato !== null && (

                        <section className="card dettaglio-paziente">
                            <div className="dettaglio-paziente-intestazione">
                                <h2>
                                    Dettaglio paziente
                                </h2>
                                <Pulsante
                                    variante="outline"
                                    onClick={chiudiDettaglio}
                                >
                                    <X size={18} />
                                    Chiudi
                                </Pulsante>
                            </div>


                            {caricamentoDettaglio ? (

                                <Caricamento
                                    messaggio="Caricamento del dettaglio..."
                                />
                            ) : erroreDettaglio ? (

                                <div className="dashboard-errore">
                                    <Messaggio tipo="danger">
                                        {erroreDettaglio}
                                    </Messaggio>
                                    <Pulsante
                                        variante="outline"
                                        onClick={() =>
                                            setTentativoDettaglio(
                                                precedente => precedente + 1
                                            )
                                        }
                                    >
                                        <RotateCcw size={18} />
                                        Riprova
                                    </Pulsante>
                                </div>
                            ) : dettaglio && (
                                <>
                                    {/* Identità del paziente */}
                                    <div className="dettaglio-paziente-identita">
                                        <div className="scheda-paziente-avatar">
                                            {
                                                generaIniziali(
                                                    dettaglio
                                                )
                                            }
                                        </div>
                                        <div>
                                            <h2>
                                                {dettaglio.nome}
                                                {" "}
                                                {dettaglio.cognome}
                                            </h2>
                                            <p>
                                                Data di nascita:
                                                {" "}
                                                {
                                                    formattaData(
                                                        dettaglio.data_nascita
                                                    )
                                                }
                                            </p>
                                        </div>
                                    </div>

                                    {/* Statistiche delle prenotazioni */}
                                    <div className="dettaglio-paziente-statistiche">
                                        <div className="paziente-statistica paziente-statistica-attive">
                                            <CalendarCheck size={26} />
                                            <strong>
                                                {
                                                    prenotazioniAttive.length
                                                }
                                            </strong>
                                            <span>
                                                Prenotazioni attive
                                            </span>
                                        </div>
                                        <div className="paziente-statistica paziente-statistica-passate">
                                            <History size={26} />
                                            <strong>
                                                {
                                                    prenotazioniPassate.length
                                                }
                                            </strong>
                                            <span>
                                                Prenotazioni passate
                                            </span>
                                        </div>
                                    </div>


                                    {/* Prenotazioni attive */}
                                    <div className="paziente-storico">
                                        <div className="dashboard-sezione-titolo">
                                            <h2>
                                                Prenotazioni attive
                                            </h2>
                                            <CalendarCheck size={23} />
                                        </div>
                                        {prenotazioniAttive.length === 0 ? (
                                            <p className="paziente-storico-vuoto">
                                                Nessuna prenotazione attiva.
                                            </p>
                                        ) : (
                                            <div className="paziente-storico-elenco">
                                                {prenotazioniAttive.map(
                                                    prenotazione => (

                                                        <SchedaAppuntamento
                                                            key={
                                                                prenotazione.id_prenotazione
                                                            }
                                                            prenotazione={
                                                                prenotazione
                                                            }
                                                        />
                                                    )
                                                )}
                                            </div>
                                        )}
                                    </div>


                                    {/* Prenotazioni passate */}
                                    <div className="paziente-storico">
                                        <div className="dashboard-sezione-titolo">
                                            <h2>
                                                Prenotazioni passate
                                            </h2>
                                            <History size={23} />
                                        </div>
                                        {prenotazioniPassate.length === 0 ? (

                                            <p className="paziente-storico-vuoto">
                                                Nessuna prenotazione passata.
                                            </p>
                                        ) : (
                                            <div className="paziente-storico-elenco">
                                                {prenotazioniPassate.map(
                                                    prenotazione => (

                                                        <SchedaAppuntamento
                                                            key={
                                                                prenotazione.id_prenotazione
                                                            }
                                                            prenotazione={
                                                                prenotazione
                                                            }
                                                        />
                                                    )
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </>
                            )}
                        </section>
                    )}


                    {/* Informazioni sulla riservatezza */}
                    <section className="appuntamenti-nota">
                        <ShieldCheck
                            size={26}
                            aria-hidden="true"
                        />
                        <div>
                            <h3>
                                Riservatezza dei dati dei pazienti
                            </h3>
                            <p>
                                Le informazioni visualizzate
                                riguardano esclusivamente i
                                pazienti associati alle tue
                                attività.
                            </p>
                        </div>
                    </section>
                </>
            )}
        </div>
    );
}
export default Pazienti;