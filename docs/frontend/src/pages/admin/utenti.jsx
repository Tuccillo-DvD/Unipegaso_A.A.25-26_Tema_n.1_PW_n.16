import { useState, useEffect, useRef } from "react";
import {
    Users,
    UserRound,
    Stethoscope,
    ClipboardList,
    ShieldCheck,
    Search,
    SearchX,
    RotateCcw,
    Mail,
    Phone,
    CalendarDays,
    CreditCard,
    UserCheck,
    Eye,
    X,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import { recuperaUtenti } from "../../services/utenti";
import { formattaData } from "../../utils/formattazione";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";


/* Configurazione dei ruoli */
const RUOLI = [
    {
        valore: "PAZIENTE",
        titolo: "Pazienti",
        etichetta: "Paziente",
        icona: UserRound,
        classe: "paziente",
    },
    {
        valore: "MEDICO",
        titolo: "Medici",
        etichetta: "Medico",
        icona: Stethoscope,
        classe: "medico",
    },
    {
        valore: "SEGRETERIA",
        titolo: "Segreteria",
        etichetta: "Segreteria",
        icona: ClipboardList,
        classe: "segreteria",
    },
    {
        valore: "ADMIN",
        titolo: "Amministratori",
        etichetta: "Amministratore",
        icona: ShieldCheck,
        classe: "amministratore",
    },
];


/* Visualizzazione del ruolo */
function RuoloUtente({ ruolo }) {

    const configurazione = RUOLI.find(
        elemento => elemento.valore === ruolo
    );
    return (
        <span
            className={
                "badge admin-ruolo-" +
                (configurazione?.classe || "altro")
            }
        >
            {configurazione?.etichetta || ruolo}
        </span>
    );
}


/* Visualizzazione dello stato dell'account */
function StatoAccount({ attivo }) {

    return (
        <span
            className={
                attivo
                    ? "badge badge-completed"
                    : "badge badge-cancelled"
            }
        >
            {attivo ? "Attivo" : "Non attivo"}
        </span>
    );
}


/* Generazione delle iniziali */
function generaIniziali(utente) {

    return (
        (utente.nome?.charAt(0) || "") +
        (utente.cognome?.charAt(0) || "")
    ).toUpperCase();
}


/* Campo informativo */
function CampoUtente({
    icona: Icona,
    titolo,
    valore,
}) {

    return (
        <div className="anagrafica-campo">
            <Icona size={20} aria-hidden="true" />
            <div>
                <dt>{titolo}</dt>
                <dd>{valore ?? "Non specificato"}</dd>
            </div>
        </div>
    );
}


/* Ordinamento alfabetico */
function confrontaNominativi(a, b) {

    return (
        a.cognome.localeCompare(b.cognome, "it") ||
        a.nome.localeCompare(b.nome, "it") ||
        a.id_utente - b.id_utente
    );
}


/* Ordinamento per data di registrazione */
function confrontaRegistrazioni(a, b, decrescente) {

    const dataA = Date.parse(a.data_creazione);
    const dataB = Date.parse(b.data_creazione);
    const validaA = Number.isFinite(dataA);
    const validaB = Number.isFinite(dataB);
    if (!validaA && !validaB) {
        return confrontaNominativi(a, b);
    }
    if (!validaA) {
        return 1;
    }
    if (!validaB) {
        return -1;
    }
    return decrescente
        ? dataB - dataA || b.id_utente - a.id_utente
        : dataA - dataB || a.id_utente - b.id_utente;
}


/* Pagina di consultazione degli utenti */
function Utenti() {

    const { utente, token, logout } =
        useAutenticazione();
    const riferimentoDettaglio = useRef(null);


    /* Stato dei dati */
    const [utenti, setUtenti] = useState([]);
    const [inCaricamento, setInCaricamento] =
        useState(true);
    const [errore, setErrore] = useState("");
    const [tentativo, setTentativo] = useState(0);


    /* Filtri e ordinamento */
    const [ricerca, setRicerca] = useState("");
    const [filtroRuolo, setFiltroRuolo] = useState("");
    const [filtroStato, setFiltroStato] = useState("");
    const [ordinamento, setOrdinamento] =
        useState("ALFABETICO");


    /* Utente selezionato */
    const [idUtenteSelezionato, setIdUtenteSelezionato] =
        useState(null);


    /* Recupero degli utenti dal backend */
    useEffect(() => {

        const controller = new AbortController();
        async function caricaUtenti() {

            setInCaricamento(true);
            setErrore("");
            try {

                const dati = await recuperaUtenti(
                    token,
                    controller.signal
                );
                if (controller.signal.aborted) {
                    return;
                }
                if (!Array.isArray(dati)) {
                    throw new Error(
                        "Il formato dei dati ricevuti non è valido."
                    );
                }
                setUtenti(dati);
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
        caricaUtenti();
        return () => controller.abort();
    }, [token, logout, tentativo]);


    /* Statistiche per ruolo */
    const statistiche = RUOLI.map(ruolo => ({
        ...ruolo,
        numero: utenti.filter(
            elemento => elemento.ruolo === ruolo.valore
        ).length,
    }));


    /* Ricerca degli utenti */
    const testoRicerca =
        ricerca.trim().toLowerCase();
    const utentiFiltrati = utenti
        .filter(elemento => {

            const nominativo =
                `${elemento.nome} ${elemento.cognome}`
                    .toLowerCase();
            const nominativoInverso =
                `${elemento.cognome} ${elemento.nome}`
                    .toLowerCase();
            const email =
                (elemento.email || "").toLowerCase();
            const corrispondeRicerca =
                nominativo.includes(testoRicerca) ||
                nominativoInverso.includes(testoRicerca) ||
                email.includes(testoRicerca) ||
                String(elemento.id_utente)
                    .includes(testoRicerca);
            const corrispondeRuolo =
                !filtroRuolo ||
                elemento.ruolo === filtroRuolo;
            const corrispondeStato =
                !filtroStato ||
                (
                    filtroStato === "ATTIVO" &&
                    elemento.attivo
                ) ||
                (
                    filtroStato === "INATTIVO" &&
                    !elemento.attivo
                );
            return (
                corrispondeRicerca &&
                corrispondeRuolo &&
                corrispondeStato
            );
        })
        .sort((a, b) => {

            if (ordinamento === "RECENTI") {
                return confrontaRegistrazioni(a, b, true);
            }
            if (ordinamento === "MENO_RECENTI") {
                return confrontaRegistrazioni(a, b, false);
            }
            return confrontaNominativi(a, b);
        });


    /* Individuazione dell'utente selezionato */
    const utenteSelezionato = utenti.find(
        elemento =>
            elemento.id_utente === idUtenteSelezionato
    ) || null;


    /* Scorrimento automatico verso il dettaglio */
    useEffect(() => {

        if (idUtenteSelezionato !== null) {

            riferimentoDettaglio.current?.focus({
                preventScroll: true,
            });
            riferimentoDettaglio.current?.scrollIntoView({
                behavior: "auto",
                block: "start",
            });
        }
    }, [idUtenteSelezionato]);


    /* Selezione dell'utente */
    function visualizzaDettaglio(idUtente) {

        if (idUtente === idUtenteSelezionato) {

            riferimentoDettaglio.current?.focus({
                preventScroll: true,
            });
            riferimentoDettaglio.current?.scrollIntoView({
                behavior: "auto",
                block: "start",
            });
            return;
        }
        setIdUtenteSelezionato(idUtente);
    }


    /* Chiusura del dettaglio */
    function chiudiDettaglio() {

        const pulsante = document.getElementById(
            `admin-dettaglio-${idUtenteSelezionato}`
        );
        setIdUtenteSelezionato(null);
        pulsante?.focus();
    }


    /* Ripristino dei filtri */
    function azzeraFiltri() {

        setRicerca("");
        setFiltroRuolo("");
        setFiltroStato("");
        setOrdinamento("ALFABETICO");
        setIdUtenteSelezionato(null);
    }


    /* Aggiornamento manuale */
    function aggiornaUtenti() {

        setIdUtenteSelezionato(null);
        setTentativo(
            precedente => precedente + 1
        );
    }
    const filtriAttivi =
        ricerca.trim() !== "" ||
        filtroRuolo !== "" ||
        filtroStato !== "";


    /* Interfaccia della pagina */
    return (
        <div className="dashboard">
            <div className="appuntamenti-intestazione">
                <div className="dashboard-titolo">
                    <h1>Consultazione utenti</h1>
                    <p>
                        Consulta gli account registrati
                        nella piattaforma.
                    </p>
                </div>
                <Pulsante
                    variante="outline"
                    disabilitato={inCaricamento}
                    onClick={aggiornaUtenti}
                >
                    <RotateCcw size={18} />
                    Aggiorna
                </Pulsante>
            </div>


            {/* Caricamento ed errori */}
            {inCaricamento ? (

                <Caricamento
                    messaggio="Caricamento degli utenti..."
                />
            ) : errore ? (

                <div className="dashboard-errore">
                    <Messaggio tipo="danger">
                        {errore}
                    </Messaggio>
                    <Pulsante
                        variante="outline"
                        onClick={aggiornaUtenti}
                    >
                        <RotateCcw size={18} />
                        Riprova
                    </Pulsante>
                </div>
            ) : (
                <>
                    {/* Statistiche generali */}
                    <section className="dashboard-statistiche">
                        {statistiche.map(statistica => {

                            const Icona = statistica.icona;
                            return (
                                <article
                                    key={statistica.valore}
                                    className="card dashboard-statistica"
                                >
                                    <div
                                        className={
                                            "dashboard-statistica-icona " +
                                            `admin-ruolo-${statistica.classe}`
                                        }
                                    >
                                        <Icona size={26} />
                                    </div>

                                    <strong className="dashboard-statistica-valore">
                                        {statistica.numero}
                                    </strong>
                                    <span>
                                        {statistica.titolo}
                                    </span>
                                </article>
                            );
                        })}
                    </section>


                    {/* Ricerca e filtri */}
                    <section className="card admin-utenti-filtri">
                        <div className="dashboard-sezione-titolo">
                            <h2>Ricerca e filtri</h2>
                            <Search size={24} />
                        </div>
                        <div className="admin-utenti-filtri-griglia">
                            <div className="form-group">
                                <label
                                    htmlFor="admin-ricerca"
                                    className="form-label"
                                >
                                    Cerca utente
                                </label>
                                <div className="campo-ricerca">
                                    <Search size={20} />
                                    <input
                                        id="admin-ricerca"
                                        type="search"
                                        className="form-control"
                                        placeholder="Nome, cognome, email o ID..."
                                        value={ricerca}
                                        onChange={evento => {
                                            setRicerca(evento.target.value);
                                            setIdUtenteSelezionato(null);
                                        }}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label
                                    htmlFor="admin-ruolo"
                                    className="form-label"
                                >
                                    Ruolo
                                </label>
                                <select
                                    id="admin-ruolo"
                                    className="form-control"
                                    value={filtroRuolo}
                                    onChange={evento => {
                                        setFiltroRuolo(evento.target.value);
                                        setIdUtenteSelezionato(null);
                                    }}
                                >
                                    <option value="">
                                        Tutti i ruoli
                                    </option>
                                    {RUOLI.map(ruolo => (
                                        <option
                                            key={ruolo.valore}
                                            value={ruolo.valore}
                                        >
                                            {ruolo.etichetta}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label
                                    htmlFor="admin-stato"
                                    className="form-label"
                                >
                                    Stato account
                                </label>
                                <select
                                    id="admin-stato"
                                    className="form-control"
                                    value={filtroStato}
                                    onChange={evento => {
                                        setFiltroStato(evento.target.value);
                                        setIdUtenteSelezionato(null);
                                    }}
                                >
                                    <option value="">
                                        Tutti gli stati
                                    </option>
                                    <option value="ATTIVO">
                                        Attivo
                                    </option>
                                    <option value="INATTIVO">
                                        Non attivo
                                    </option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label
                                    htmlFor="admin-ordinamento"
                                    className="form-label"
                                >
                                    Ordinamento
                                </label>
                                <select
                                    id="admin-ordinamento"
                                    className="form-control"
                                    value={ordinamento}
                                    onChange={evento =>
                                        setOrdinamento(evento.target.value)
                                    }
                                >
                                    <option value="ALFABETICO">
                                        Cognome (A-Z)
                                    </option>
                                    <option value="RECENTI">
                                        Registrati di recente
                                    </option>
                                    <option value="MENO_RECENTI">
                                        Registrati da più tempo
                                    </option>
                                </select>
                            </div>
                        </div>
                        <Pulsante
                            variante="outline"
                            disabilitato={
                                !filtriAttivi &&
                                ordinamento === "ALFABETICO"
                            }
                            onClick={azzeraFiltri}
                        >
                            <RotateCcw size={18} />
                            Azzera filtri
                        </Pulsante>
                    </section>


                    {/* Numero dei risultati */}
                    <p
                        className="pazienti-risultati"
                        aria-live="polite"
                    >
                        {utentiFiltrati.length}
                        {" di "}
                        {utenti.length}
                        {" utenti visualizzati"}
                    </p>


                    {/* Elenco degli utenti */}
                    {utentiFiltrati.length === 0 ? (

                        <section className="card dashboard-appuntamento-vuoto">
                            {utenti.length === 0
                                ? <Users size={48} />
                                : <SearchX size={48} />}
                            <h3>Nessun utente trovato</h3>
                            <p>
                                {filtriAttivi
                                    ? "Nessun utente corrisponde ai filtri applicati."
                                    : "Non risultano utenti registrati."}
                            </p>
                            {filtriAttivi && (
                                <Pulsante
                                    variante="outline"
                                    onClick={azzeraFiltri}
                                >
                                    Mostra tutti gli utenti
                                </Pulsante>
                            )}
                        </section>
                    ) : (

                        <section className="card admin-utenti-tabella">
                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">ID</th>
                                            <th scope="col">Utente</th>
                                            <th scope="col">Email</th>
                                            <th scope="col">Ruolo</th>
                                            <th scope="col">Registrazione</th>
                                            <th scope="col">Stato</th>
                                            <th scope="col">Azioni</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {utentiFiltrati.map(elemento => (

                                            <tr
                                                key={elemento.id_utente}
                                                className={
                                                    elemento.id_utente ===
                                                    idUtenteSelezionato
                                                        ? "anagrafica-riga-selezionata"
                                                        : ""
                                                }
                                            >
                                                <td className="text-muted">
                                                    #{elemento.id_utente}
                                                </td>
                                                <td>
                                                    <div className="anagrafica-nominativo">
                                                        <div className="anagrafica-avatar">
                                                            {generaIniziali(elemento)}
                                                        </div>
                                                        <div className="admin-utente-identita">
                                                            <strong>
                                                                {elemento.cognome}
                                                                {" "}
                                                                {elemento.nome}
                                                            </strong>
                                                            {elemento.id_utente ===
                                                                utente.id_utente && (

                                                                <span className="admin-utente-corrente">
                                                                    Il tuo account
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="admin-utente-email">
                                                    {elemento.email}
                                                </td>
                                                <td>
                                                    <RuoloUtente
                                                        ruolo={elemento.ruolo}
                                                    />
                                                </td>
                                                <td className="admin-utente-data">
                                                    {formattaData(
                                                        elemento.data_creazione
                                                    )}
                                                </td>
                                                <td>
                                                    <StatoAccount
                                                        attivo={elemento.attivo}
                                                    />
                                                </td>
                                                <td>
                                                    <Pulsante
                                                        id={
                                                            `admin-dettaglio-${elemento.id_utente}`
                                                        }
                                                        variante="outline"
                                                        className="admin-dettaglio-btn"
                                                        aria-expanded={
                                                            idUtenteSelezionato ===
                                                            elemento.id_utente
                                                        }
                                                        onClick={() =>
                                                            visualizzaDettaglio(
                                                                elemento.id_utente
                                                            )
                                                        }
                                                    >
                                                        <Eye size={17} />
                                                        Dettaglio
                                                    </Pulsante>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}


                    {/* Dettaglio dell'utente */}
                    {utenteSelezionato && (

                        <section
                            ref={riferimentoDettaglio}
                            tabIndex={-1}
                            aria-label="Dettaglio utente"
                            className="card dettaglio-paziente admin-utente-dettaglio"
                        >
                            <div className="dettaglio-paziente-intestazione">
                                <h2>Dettaglio utente</h2>
                                <Pulsante
                                    variante="outline"
                                    onClick={chiudiDettaglio}
                                >
                                    <X size={18} />
                                    Chiudi
                                </Pulsante>
                            </div>


                            {/* Identità dell'utente */}
                            <div className="dettaglio-paziente-identita">
                                <div className="scheda-paziente-avatar">
                                    {generaIniziali(utenteSelezionato)}
                                </div>
                                <div className="anagrafica-identita">
                                    <h2>
                                        {utenteSelezionato.nome}
                                        {" "}
                                        {utenteSelezionato.cognome}
                                    </h2>
                                    <p>
                                        Utente #{utenteSelezionato.id_utente}
                                    </p>
                                    <div className="admin-dettaglio-stati">
                                        <RuoloUtente
                                            ruolo={utenteSelezionato.ruolo}
                                        />
                                        <StatoAccount
                                            attivo={utenteSelezionato.attivo}
                                        />
                                    </div>
                                </div>
                            </div>


                            {/* Informazioni generali */}
                            <div className="anagrafica-sezione">
                                <div className="dashboard-sezione-titolo">
                                    <h2>Informazioni generali</h2>
                                    <UserRound size={24} />
                                </div>
                                <dl className="anagrafica-griglia">
                                    <CampoUtente
                                        icona={CreditCard}
                                        titolo="Identificativo utente"
                                        valore={utenteSelezionato.id_utente}
                                    />
                                    <CampoUtente
                                        icona={UserRound}
                                        titolo="Nome"
                                        valore={utenteSelezionato.nome}
                                    />
                                    <CampoUtente
                                        icona={UserRound}
                                        titolo="Cognome"
                                        valore={utenteSelezionato.cognome}
                                    />
                                    <CampoUtente
                                        icona={ShieldCheck}
                                        titolo="Ruolo"
                                        valore={
                                            RUOLI.find(
                                                r => r.valore === utenteSelezionato.ruolo
                                            )?.etichetta ||
                                            utenteSelezionato.ruolo
                                        }
                                    />
                                    <CampoUtente
                                        icona={CalendarDays}
                                        titolo="Data di registrazione"
                                        valore={formattaData(
                                            utenteSelezionato.data_creazione
                                        )}
                                    />
                                    <CampoUtente
                                        icona={UserCheck}
                                        titolo="Stato account"
                                        valore={
                                            utenteSelezionato.attivo
                                                ? "Attivo"
                                                : "Non attivo"
                                        }
                                    />
                                </dl>
                            </div>


                            {/* Recapiti */}
                            <div className="anagrafica-sezione">
                                <div className="dashboard-sezione-titolo">
                                    <h2>Recapiti</h2>
                                    <Phone size={24} />
                                </div>
                                <dl className="anagrafica-griglia">
                                    <CampoUtente
                                        icona={Mail}
                                        titolo="Email"
                                        valore={utenteSelezionato.email}
                                    />
                                    <CampoUtente
                                        icona={Phone}
                                        titolo="Telefono"
                                        valore={
                                            utenteSelezionato.telefono ||
                                            "Non specificato"
                                        }
                                    />
                                </dl>
                            </div>
                            <Messaggio tipo="info">
                                Le informazioni dell'utente
                                sono disponibili in sola lettura.
                            </Messaggio>
                        </section>
                    )}
                </>
            )}


            {/* Informazioni sulle autorizzazioni */}
            <section className="appuntamenti-nota">
                <ShieldCheck size={26} />
                <div>
                    <h3>Autorizzazioni amministrative</h3>
                    <p>
                        La consultazione degli utenti
                        è riservata agli amministratori
                        della piattaforma. Non sono previste
                        operazioni di modifica o eliminazione
                        degli account attraverso questa pagina.
                    </p>
                </div>
            </section>
        </div>
    );
}
export default Utenti;