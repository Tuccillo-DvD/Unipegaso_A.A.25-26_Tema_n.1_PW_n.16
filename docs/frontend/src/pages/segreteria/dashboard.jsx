import {
    useState,
    useEffect,
} from "react";

import { Link } from "react-router-dom";
import {
    CalendarDays,
    CalendarCheck,
    CalendarPlus,
    CircleCheck,
    Users,
    ClipboardList,
    ArrowRight,
    RotateCcw,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import {
    recuperaPrenotazioni,
} from "../../services/prenotazioni";

import {
    recuperaPazienti,
} from "../../services/utenti";

import {
    formattaData,
    formattaOra,
    dataOdierna,
} from "../../utils/formattazione";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";
import StatoPrenotazione from "../../components/statoprenotazione";


/* Collegamenti rapidi */
const collegamentiRapidi = [

    {
        titolo: "Nuova prenotazione",
        descrizione:
            "Prenota una prestazione per conto del paziente.",
        percorso: "/segreteria/nuova-prenotazione",
        icona: CalendarPlus,
    },
    {
        titolo: "Gestione prenotazioni",
        descrizione:
            "Consulta e gestisci gli appuntamenti del centro.",
        percorso: "/segreteria/prenotazioni",
        icona: CalendarDays,
    },
    {
        titolo: "Anagrafica pazienti",
        descrizione:
            "Consulta i dati anagrafici dei pazienti registrati.",
        percorso: "/segreteria/pazienti",
        icona: Users,
    },
];


/* Dashboard della segreteria */
function Dashboard() {

    const {
        utente,
        token,
        logout,
    } = useAutenticazione();


    /* Stato dei dati */
    const [prenotazioni, setPrenotazioni] =
        useState([]);
    const [pazienti, setPazienti] =
        useState([]);
    const [pazientiDisponibili, setPazientiDisponibili] =
        useState(false);


    /* Stato della pagina */
    const [inCaricamento, setInCaricamento] =
        useState(true);
    const [errore, setErrore] =
        useState("");
    const [avviso, setAvviso] =
        useState("");
    const [tentativo, setTentativo] =
        useState(0);


    /* Recupero dei dati dal backend */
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
                ] = await Promise.allSettled([

                    recuperaPrenotazioni(
                        token,
                        {},
                        controller.signal
                    ),
                    recuperaPazienti(
                        token,
                        controller.signal
                    ),
                ]);

                if (controller.signal.aborted) {
                    return;
                }


                /* Verifica della sessione */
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


                /* Recupero delle prenotazioni */
                if (
                    risultatoPrenotazioni.status === "rejected"
                ) {

                    throw risultatoPrenotazioni.reason;
                }

                setPrenotazioni(
                    risultatoPrenotazioni.value
                );


                /* Recupero dell'anagrafica */
                if (
                    risultatoPazienti.status === "fulfilled"
                ) {

                    setPazienti(
                        risultatoPazienti.value
                    );
                    setPazientiDisponibili(true);
                } else {

                    setPazienti([]);
                    setPazientiDisponibili(false);
                    setAvviso(

                        "Non è stato possibile recuperare " +
                        "il numero dei pazienti registrati."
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


    /* Data corrente */
    const oggi = dataOdierna();


    /* Appuntamenti della giornata */
    const appuntamentiOggi = prenotazioni
        .filter(prenotazione =>
            prenotazione.data_appuntamento === oggi &&
            prenotazione.stato !== "ANNULLATA"
        )
        .sort((a, b) =>
            a.ora_inizio.localeCompare(b.ora_inizio)
        );


    /* Prenotazioni confermate */
    const prenotazioniConfermate =
        prenotazioni.filter(

            prenotazione =>
                prenotazione.stato === "CONFERMATA"
        ).length;


    /* Prestazioni completate */
    const prestazioniCompletate =
        prenotazioni.filter(

            prenotazione =>
                prenotazione.stato === "COMPLETATA"
        ).length;


    /* Configurazione delle statistiche */
    const statistiche = [

        {
            titolo: "Appuntamenti oggi",
            valore: appuntamentiOggi.length,
            icona: CalendarDays,
            colore: "totale",
        },
        {
            titolo: "Prenotazioni confermate",
            valore: prenotazioniConfermate,
            icona: CalendarCheck,
            colore: "confermate",
        },
        {
            titolo: "Prestazioni completate",
            valore: prestazioniCompletate,
            icona: CircleCheck,
            colore: "completate",
        },
        {
            titolo: "Pazienti registrati",
            valore: pazientiDisponibili
                ? pazienti.length
                : "—",
            icona: Users,
            colore: "pazienti",
        },
    ];


    /* Aggiornamento manuale dei dati */
    function aggiornaDati() {

        setTentativo(
            precedente => precedente + 1
        );
    }


    /* Interfaccia della dashboard */
    return (

        <div className="dashboard">
            <div className="appuntamenti-intestazione">
                <div className="dashboard-titolo">
                    <h1>Dashboard segreteria</h1>
                    <p>
                        Riepilogo delle attività del
                        centro polidiagnostico.
                    </p>
                </div>
                <Pulsante
                    variante="outline"
                    disabilitato={inCaricamento}
                    onClick={aggiornaDati}
                >
                    <RotateCcw size={18} />
                    Aggiorna
                </Pulsante>
            </div>


            {/* Messaggio di benvenuto */}
            <section className="dashboard-benvenuto">
                <div>
                    <h2>
                        Ciao, {utente.nome}{" "}
                        {utente.cognome}!
                    </h2>
                    <p>
                        Gestisci le prenotazioni,
                        consulta l'anagrafica dei pazienti
                        e organizza le attività
                        amministrative del centro.
                    </p>
                    <Link
                        to="/segreteria/nuova-prenotazione"
                        className="btn btn-primary"
                    >
                        <CalendarPlus size={20} />
                        Nuova prenotazione
                    </Link>
                </div>
                <div className="dashboard-benvenuto-icona">
                    <ClipboardList
                        size={96}
                        strokeWidth={1.4}
                        aria-hidden="true"
                    />
                </div>
            </section>


            {/* Caricamento dei dati */}
            {inCaricamento ? (

                <Caricamento
                    messaggio="Caricamento della dashboard..."
                />
            ) : errore ? (

                <div className="dashboard-errore">
                    <Messaggio tipo="danger">
                        {errore}
                    </Messaggio>
                    <Pulsante
                        variante="outline"
                        onClick={aggiornaDati}
                    >
                        <RotateCcw size={18} />
                        Riprova
                    </Pulsante>
                </div>
            ) : (
                <>
                    {/* Avvisi */}
                    {avviso && (

                        <Messaggio tipo="warning">
                            {avviso}
                        </Messaggio>
                    )}


                    {/* Statistiche */}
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


                    {/* Agenda giornaliera */}
                    <section className="card dashboard-agenda-segreteria">
                        <div className="dashboard-sezione-titolo">
                            <h2>Agenda giornaliera</h2>
                            <CalendarDays size={24} />
                        </div>
                        <p className="dashboard-data-odierna">
                            {formattaData(oggi)}
                            {" — "}
                            {appuntamentiOggi.length}
                            {" "}
                            {appuntamentiOggi.length === 1
                                ? "appuntamento"
                                : "appuntamenti"}
                        </p>
                        {appuntamentiOggi.length === 0 ? (

                            <div className="dashboard-appuntamento-vuoto">
                                <CalendarDays size={44} />
                                <h3>
                                    Nessun appuntamento previsto
                                </h3>
                                <p>
                                    Non risultano appuntamenti
                                    non annullati per la
                                    giornata corrente.
                                </p>
                                <Link
                                    to="/segreteria/nuova-prenotazione"
                                    className="btn btn-primary"
                                >
                                    <CalendarPlus size={18} />
                                    Nuova prenotazione
                                </Link>
                            </div>
                        ) : (

                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">ID</th>
                                            <th scope="col">Orario</th>
                                            <th scope="col">Paziente</th>
                                            <th scope="col">Esame</th>
                                            <th scope="col">Medico</th>
                                            <th scope="col">Stato</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {appuntamentiOggi.map(
                                            prenotazione => (

                                                <tr
                                                    key={
                                                        prenotazione.id_prenotazione
                                                    }
                                                >
                                                    <td className="text-muted">
                                                        #{prenotazione.id_prenotazione}
                                                    </td>
                                                    <td className="dashboard-orario">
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
                                                    </td>
                                                    <td>
                                                        {
                                                            [
                                                                prenotazione.nome_paziente,
                                                                prenotazione.cognome_paziente,
                                                            ]
                                                                .filter(Boolean)
                                                                .join(" ")
                                                            ||
                                                            `Paziente n. ${prenotazione.id_paziente}`
                                                        }
                                                    </td>
                                                    <td>
                                                        {
                                                            prenotazione.nome_esame
                                                            ||
                                                            `Esame n. ${prenotazione.id_esame}`
                                                        }
                                                    </td>
                                                    <td>
                                                        {
                                                            [
                                                                prenotazione.nome_medico,
                                                                prenotazione.cognome_medico,
                                                            ]
                                                                .filter(Boolean)
                                                                .join(" ")
                                                            ||
                                                            `Medico n. ${prenotazione.id_medico}`
                                                        }
                                                    </td>
                                                    <td>
                                                        <StatoPrenotazione
                                                            stato={
                                                                prenotazione.stato
                                                            }
                                                        />
                                                    </td>
                                                </tr>
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <div className="dashboard-tabella-azioni">
                            <Link
                                to="/segreteria/prenotazioni"
                                className="btn btn-outline"
                            >
                                Tutte le prenotazioni
                                <ArrowRight size={18} />
                            </Link>
                        </div>
                    </section>
                </>
            )}


            {/* Collegamenti rapidi */}
            <section>
                <div className="dashboard-sezione-titolo">
                    <h2>Accesso rapido</h2>
                </div>
                <div className="dashboard-collegamenti">
                    {collegamentiRapidi.map(collegamento => {

                        const Icona = collegamento.icona;
                        return (

                            <Link
                                key={collegamento.percorso}
                                to={collegamento.percorso}
                                className="card dashboard-collegamento"
                            >
                                <div className="dashboard-collegamento-icona">
                                    <Icona
                                        size={28}
                                        aria-hidden="true"
                                    />
                                </div>
                                <h3>
                                    {collegamento.titolo}
                                </h3>
                                <p>
                                    {collegamento.descrizione}
                                </p>
                                <span>
                                    Accedi
                                    <ArrowRight size={18} />
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}
export default Dashboard;