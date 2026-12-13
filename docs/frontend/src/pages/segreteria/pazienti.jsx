import {
    useState,
    useEffect,
    useRef,
} from "react";

import { Link } from "react-router-dom";
import {
    Users,
    UserRound,
    UserCheck,
    UserX,
    Search,
    SearchX,
    RotateCcw,
    CalendarPlus,
    CalendarDays,
    Mail,
    Phone,
    MapPin,
    CreditCard,
    ShieldCheck,
    Eye,
    X,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import {
    recuperaPazienti,
} from "../../services/utenti";

import {
    formattaData,
} from "../../utils/formattazione";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";


/* Generazione delle iniziali del paziente */
function generaIniziali(paziente) {

    return (
        (paziente.nome?.charAt(0) || "") +
        (paziente.cognome?.charAt(0) || "")
    ).toUpperCase();
}


/* Stato dell'account */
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


/* Campo informativo del paziente */
function CampoAnagrafico({
    icona: Icona,
    titolo,
    valore,
}) {

    return (

        <div className="anagrafica-campo">
            <Icona
                size={20}
                aria-hidden="true"
            />
            <div>
                <dt>{titolo}</dt>
                <dd>
                    {valore ?? "Non specificato"}
                </dd>
            </div>
        </div>
    );
}


/* Pagina anagrafica pazienti */
function Pazienti() {

    const { token, logout } =
        useAutenticazione();
    const riferimentoDettaglio = useRef(null);


    /* Stato dei dati */
    const [pazienti, setPazienti] =
        useState([]);
    const [inCaricamento, setInCaricamento] =
        useState(true);
    const [errore, setErrore] =
        useState("");
    const [tentativo, setTentativo] =
        useState(0);


    /* Filtri di ricerca */
    const [ricerca, setRicerca] =
        useState("");
    const [filtroStato, setFiltroStato] =
        useState("TUTTI");


    /* Paziente selezionato */
    const [idPazienteSelezionato, setIdPazienteSelezionato] =
        useState(null);


    /* Recupero dei pazienti dal backend */
    useEffect(() => {

        const controller = new AbortController();
        async function caricaPazienti() {

            setInCaricamento(true);
            setErrore("");
            try {

                const dati = await recuperaPazienti(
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


    /* Statistiche generali */
    const numeroPazientiAttivi =
        pazienti.filter(paziente =>
            paziente.attivo
        ).length;
    const numeroPazientiInattivi =
        pazienti.filter(paziente =>
            !paziente.attivo
        ).length;
    const statistiche = [

        {
            titolo: "Pazienti registrati",
            valore: pazienti.length,
            icona: Users,
            colore: "totale",
        },
        {
            titolo: "Account attivi",
            valore: numeroPazientiAttivi,
            icona: UserCheck,
            colore: "completate",
        },
        {
            titolo: "Account non attivi",
            valore: numeroPazientiInattivi,
            icona: UserX,
            colore: "annullate",
        },
    ];


    /* Ricerca dei pazienti */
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
            const codiceFiscale =
                (paziente.codice_fiscale || "")
                    .toLowerCase();
            const email =
                (paziente.email || "")
                    .toLowerCase();
            const corrispondeRicerca =
                nominativo.includes(testoRicerca) ||
                nominativoInverso.includes(testoRicerca) ||
                codiceFiscale.includes(testoRicerca) ||
                email.includes(testoRicerca) ||
                String(paziente.id_paziente)
                    .includes(testoRicerca);
            const corrispondeStato =
                filtroStato === "TUTTI" ||
                (
                    filtroStato === "ATTIVI" &&
                    paziente.attivo
                ) ||
                (
                    filtroStato === "INATTIVI" &&
                    !paziente.attivo
                );
            return (
                corrispondeRicerca &&
                corrispondeStato
            );
        })
        .sort((a, b) =>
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


    /* Individuazione del paziente selezionato */
    const pazienteSelezionato = pazienti.find(

        paziente =>
            paziente.id_paziente ===
                idPazienteSelezionato
    ) || null;


    /* Scorrimento automatico verso il dettaglio */
    useEffect(() => {

        if (idPazienteSelezionato !== null) {

            riferimentoDettaglio.current?.focus({
                preventScroll: true,
            });
            riferimentoDettaglio.current?.scrollIntoView({
                behavior: "auto",
                block: "start",
            });
        }
    }, [idPazienteSelezionato]);


    /* Selezione del paziente */
    function visualizzaDettaglio(idPaziente) {

        if (idPaziente === idPazienteSelezionato) {

            riferimentoDettaglio.current?.focus({
                preventScroll: true,
            });
            riferimentoDettaglio.current?.scrollIntoView({
                behavior: "auto",
                block: "start",
            });
            return;
        }
        setIdPazienteSelezionato(idPaziente);
    }


    /* Chiusura del dettaglio */
    function chiudiDettaglio() {

        const pulsante = document.getElementById(
            `dettaglio-paziente-${idPazienteSelezionato}`
        );
        setIdPazienteSelezionato(null);
        pulsante?.focus();
    }


    /* Modifica della ricerca */
    function modificaRicerca(evento) {

        setRicerca(evento.target.value);
        setIdPazienteSelezionato(null);
    }


    /* Modifica del filtro per stato */
    function modificaStato(evento) {

        setFiltroStato(evento.target.value);
        setIdPazienteSelezionato(null);
    }


    /* Ripristino dei filtri */
    function azzeraFiltri() {

        setRicerca("");
        setFiltroStato("TUTTI");
        setIdPazienteSelezionato(null);
    }


    /* Aggiornamento manuale */
    function aggiornaPazienti() {

        setIdPazienteSelezionato(null);
        setTentativo(
            precedente => precedente + 1
        );
    }
    const filtriAttivi =
        ricerca.trim() !== "" ||
        filtroStato !== "TUTTI";


    /* Interfaccia della pagina */
    return (

        <div className="dashboard">
            <div className="appuntamenti-intestazione">
                <div className="dashboard-titolo">
                    <h1>Anagrafica pazienti</h1>
                    <p>
                        Consulta le informazioni
                        anagrafiche dei pazienti
                        registrati presso il centro.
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


            {/* Caricamento dei dati */}
            {inCaricamento ? (

                <Caricamento
                    messaggio="Caricamento dell'anagrafica..."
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
                    {/* Statistiche generali */}
                    <section className="anagrafica-statistiche">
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


                    {/* Ricerca e filtri */}
                    <section className="card anagrafica-filtri">
                        <div className="dashboard-sezione-titolo">
                            <h2>Ricerca pazienti</h2>
                            <Search size={24} />
                        </div>
                        <div className="anagrafica-filtri-griglia">
                            <div className="form-group">
                                <label
                                    htmlFor="anagrafica-ricerca"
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
                                        id="anagrafica-ricerca"
                                        type="search"
                                        className="form-control"
                                        placeholder="Nome, cognome, codice fiscale, email o ID..."
                                        value={ricerca}
                                        onChange={modificaRicerca}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label
                                    htmlFor="anagrafica-stato"
                                    className="form-label"
                                >
                                    Stato account
                                </label>
                                <select
                                    id="anagrafica-stato"
                                    className="form-control"
                                    value={filtroStato}
                                    onChange={modificaStato}
                                >
                                    <option value="TUTTI">
                                        Tutti i pazienti
                                    </option>
                                    <option value="ATTIVI">
                                        Account attivi
                                    </option>
                                    <option value="INATTIVI">
                                        Account non attivi
                                    </option>
                                </select>
                            </div>
                            <Pulsante
                                variante="outline"
                                disabilitato={!filtriAttivi}
                                onClick={azzeraFiltri}
                            >
                                <RotateCcw size={18} />
                                Azzera filtri
                            </Pulsante>
                        </div>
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
                            <h3>Nessun paziente trovato</h3>
                            <p>
                                {filtriAttivi
                                    ? "Nessun paziente corrisponde ai criteri selezionati."
                                    : "Non risultano pazienti registrati."}
                            </p>
                            {filtriAttivi && (

                                <Pulsante
                                    variante="outline"
                                    onClick={azzeraFiltri}
                                >
                                    Mostra tutti i pazienti
                                </Pulsante>
                            )}
                        </section>
                    ) : (

                        <section className="card anagrafica-tabella">
                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">ID</th>
                                            <th scope="col">Paziente</th>
                                            <th scope="col">Codice fiscale</th>
                                            <th scope="col">Data di nascita</th>
                                            <th scope="col">Stato</th>
                                            <th scope="col">Azioni</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pazientiFiltrati.map(paziente => (

                                            <tr
                                                key={paziente.id_paziente}
                                                className={
                                                    idPazienteSelezionato ===
                                                        paziente.id_paziente
                                                        ? "anagrafica-riga-selezionata"
                                                        : ""
                                                }
                                            >
                                                <td className="text-muted">
                                                    #{paziente.id_paziente}
                                                </td>
                                                <td>
                                                    <div className="anagrafica-nominativo">
                                                        <div className="anagrafica-avatar">
                                                            {generaIniziali(paziente)}
                                                        </div>
                                                        <strong>
                                                            {paziente.cognome}
                                                            {" "}
                                                            {paziente.nome}
                                                        </strong>
                                                    </div>
                                                </td>
                                                <td className="anagrafica-codice-fiscale">
                                                    {paziente.codice_fiscale}
                                                </td>
                                                <td>
                                                    {formattaData(
                                                        paziente.data_nascita
                                                    )}
                                                </td>
                                                <td>
                                                    <StatoAccount
                                                        attivo={paziente.attivo}
                                                    />
                                                </td>
                                                <td>
                                                    <div className="anagrafica-azioni">
                                                        <Pulsante
                                                            id={
                                                                `dettaglio-paziente-${paziente.id_paziente}`
                                                            }
                                                            variante="outline"
                                                            aria-expanded={
                                                                idPazienteSelezionato ===
                                                                    paziente.id_paziente
                                                            }
                                                            onClick={() =>
                                                                visualizzaDettaglio(
                                                                    paziente.id_paziente
                                                                )
                                                            }
                                                        >
                                                            <Eye size={17} />
                                                            Dettaglio
                                                        </Pulsante>
                                                        {paziente.attivo && (

                                                            <Link
                                                                to={
                                                                    "/segreteria/nuova-prenotazione" +
                                                                    `?id_paziente=${paziente.id_paziente}`
                                                                }
                                                                className="btn btn-primary"
                                                            >
                                                                <CalendarPlus size={17} />
                                                                Prenota
                                                            </Link>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}


                    {/* Dettaglio del paziente */}
                    {pazienteSelezionato && (

                        <section
                            ref={riferimentoDettaglio}
                            tabIndex={-1}
                            aria-label="Dettaglio paziente"
                            className="card dettaglio-paziente anagrafica-dettaglio"
                        >
                            <div className="dettaglio-paziente-intestazione">
                                <h2>Dettaglio paziente</h2>
                                <Pulsante
                                    variante="outline"
                                    onClick={chiudiDettaglio}
                                >
                                    <X size={18} />
                                    Chiudi
                                </Pulsante>
                            </div>


                            {/* Identità del paziente */}
                            <div className="dettaglio-paziente-identita">
                                <div className="scheda-paziente-avatar">
                                    {generaIniziali(

                                        pazienteSelezionato
                                    )}
                                </div>
                                <div className="anagrafica-identita">
                                    <h2>
                                        {pazienteSelezionato.nome}
                                        {" "}
                                        {pazienteSelezionato.cognome}
                                    </h2>
                                    <p>
                                        Paziente
                                        {" #"}
                                        {pazienteSelezionato.id_paziente}
                                    </p>
                                    <StatoAccount
                                        attivo={pazienteSelezionato.attivo}
                                    />
                                </div>
                            </div>


                            {/* Dati anagrafici */}
                            <div className="anagrafica-sezione">
                                <div className="dashboard-sezione-titolo">
                                    <h2>Dati anagrafici</h2>
                                    <UserRound size={24} />
                                </div>
                                <dl className="anagrafica-griglia">
                                    <CampoAnagrafico
                                        icona={UserRound}
                                        titolo="Nome"
                                        valore={pazienteSelezionato.nome}
                                    />
                                    <CampoAnagrafico
                                        icona={UserRound}
                                        titolo="Cognome"
                                        valore={pazienteSelezionato.cognome}
                                    />
                                    <CampoAnagrafico
                                        icona={CreditCard}
                                        titolo="Codice fiscale"
                                        valore={
                                            pazienteSelezionato.codice_fiscale
                                        }
                                    />
                                    <CampoAnagrafico
                                        icona={CalendarDays}
                                        titolo="Data di nascita"
                                        valore={
                                            formattaData(
                                                pazienteSelezionato.data_nascita
                                            )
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
                                    <CampoAnagrafico
                                        icona={Mail}
                                        titolo="Email"
                                        valore={pazienteSelezionato.email}
                                    />
                                    <CampoAnagrafico
                                        icona={Phone}
                                        titolo="Telefono"
                                        valore={
                                            pazienteSelezionato.telefono ||
                                            "Non specificato"
                                        }
                                    />
                                    <CampoAnagrafico
                                        icona={MapPin}
                                        titolo="Indirizzo"
                                        valore={
                                            pazienteSelezionato.indirizzo ||
                                            "Non specificato"
                                        }
                                    />
                                </dl>
                            </div>


                            {/* Azioni disponibili */}
                            {pazienteSelezionato.attivo ? (

                                <div className="anagrafica-dettaglio-azioni">
                                    <Link
                                        to={
                                            "/segreteria/nuova-prenotazione" +
                                            `?id_paziente=${pazienteSelezionato.id_paziente}`
                                        }
                                        className="btn btn-primary"
                                    >
                                        <CalendarPlus size={20} />
                                        Prenota prestazione
                                    </Link>
                                </div>
                            ) : (

                                <Messaggio tipo="warning">
                                    L'account del paziente non è attivo.

                                    Non è possibile effettuare
                                    nuove prenotazioni per questo paziente.
                                </Messaggio>
                            )}
                        </section>
                    )}
                </>
            )}


            {/* Informazioni sulla riservatezza */}
            <section className="appuntamenti-nota">
                <ShieldCheck
                    size={26}
                    aria-hidden="true"
                />
                <div>
                    <h3>
                        Riservatezza dei dati personali
                    </h3>
                    <p>
                        Le informazioni anagrafiche
                        devono essere consultate esclusivamente
                        per finalità amministrative autorizzate.

                        Questa pagina consente la consultazione
                        dei dati, ma non la loro modifica
                        o eliminazione.
                    </p>
                </div>
            </section>
        </div>
    );
}
export default Pazienti;
