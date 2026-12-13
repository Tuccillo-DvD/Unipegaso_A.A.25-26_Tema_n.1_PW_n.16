import {
    useState,
    useEffect,
} from "react";

import { Link } from "react-router-dom";
import {
    CalendarDays,
    CalendarCheck,
    CircleCheck,
    Stethoscope,
    Users,
    UserRound,
    FileText,
    Clock,
    ArrowRight,
    RotateCcw,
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
    formattaData,
    formattaOra,
    dataOraAppuntamento,
    dataOdierna,
} from "../../utils/formattazione";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";
import StatoPrenotazione from "../../components/statoprenotazione";


/* Collegamenti rapidi */
const collegamentiRapidi = [

    {
        titolo: "I miei pazienti",
        descrizione:
            "Consulta i pazienti e lo storico degli appuntamenti.",
        percorso: "/medico/pazienti",
        icona: Users,
    },
    {
        titolo: "Gestione referti",
        descrizione:
            "Carica e consulta i referti diagnostici.",
        percorso: "/medico/referti",
        icona: FileText,
    },
    {
        titolo: "I miei turni",
        descrizione:
            "Consulta i tuoi turni di lavoro.",
        percorso: "/medico/turni",
        icona: Clock,
    },
];


/* Dashboard del medico */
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


    /* Disponibilità dell'elenco dei pazienti */
    const [
        pazientiDisponibili,
        setPazientiDisponibili,
    ] = useState(false);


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


                /* Controllo delle prenotazioni */
                if (
                    risultatoPrenotazioni.status === "rejected"
                ) {

                    throw risultatoPrenotazioni.reason;
                }

                setPrenotazioni(
                    risultatoPrenotazioni.value
                );


                /* Recupero dei pazienti */
                setPazienti(

                    risultatoPazienti.status === "fulfilled"
                        ? risultatoPazienti.value
                        : []
                );


                setPazientiDisponibili(
                    risultatoPazienti.status === "fulfilled"
                );


                /* Recupero degli esami */
                setEsami(

                    risultatoEsami.status === "fulfilled"
                        ? risultatoEsami.value
                        : []
                );


                /* Gestione degli errori parziali */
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


    /* Associazione dei nomi degli esami */
    const nomiEsami = new Map(

        esami.map(esame => [

            esame.id_esame,
            esame.nome,
        ])
    );


    /* Associazione dei nominativi dei pazienti */
    const nomiPazienti = new Map(

        pazienti.map(paziente => [

            paziente.id_paziente,
            [paziente.nome, paziente.cognome]
                .filter(Boolean)
                .join(" "),
        ])
    );


    /* Recupero della data attuale */
    const oggi = dataOdierna();
    const adesso = new Date();

    /* Appuntamenti odierni */
    const appuntamentiOggi = prenotazioni
        .filter(prenotazione =>
            prenotazione.data_appuntamento === oggi &&
            prenotazione.stato !== "ANNULLATA"
        )
        .sort((a, b) =>
            a.ora_inizio.localeCompare(b.ora_inizio)
        );


    /* Appuntamenti futuri confermati */
    const appuntamentiFuturi = prenotazioni
        .filter(prenotazione => {
            const appuntamento =
                dataOraAppuntamento(
                    prenotazione.data_appuntamento,
                    prenotazione.ora_inizio
                );
            return (

                prenotazione.stato === "CONFERMATA" &&
                appuntamento !== null &&
                appuntamento > adesso
            );
        })

        .sort((a, b) =>
            dataOraAppuntamento(
                a.data_appuntamento,
                a.ora_inizio
            )
            -
            dataOraAppuntamento(
                b.data_appuntamento,
                b.ora_inizio
            )
        );


    /* Prestazioni completate */
    const prestazioniCompletate =
        prenotazioni.filter(

            prenotazione =>
                prenotazione.stato === "COMPLETATA"
        ).length;


    /* Prossimo appuntamento */
    const prossimoAppuntamento =
        appuntamentiFuturi[0] || null;

    /* Configurazione delle statistiche */
    const statistiche = [
        {
            titolo: "Appuntamenti oggi",
            valore: appuntamentiOggi.length,
            icona: CalendarDays,
            colore: "totale",
        },
        {
            titolo: "Prossimi appuntamenti",
            valore: appuntamentiFuturi.length,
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
            titolo: "Pazienti associati",
            valore: pazientiDisponibili
                ? pazienti.length
                : "—",
            icona: Users,
            colore: "pazienti",
        },
    ];


    /* Interfaccia della dashboard */
    return (

        <div className="dashboard">
           <div className="dashboard-titolo">
                <h1>Dashboard medico</h1>
                <p>
                    Riepilogo delle tue attività.
                </p>
            </div>

            {/* Messaggio di benvenuto */}
            <section className="dashboard-benvenuto">
                <div>
                    <h2>
                        Benvenuto, {utente.nome}{" "}
                        {utente.cognome}!
                    </h2>
                    <p>
                        Gestisci i tuoi appuntamenti,
                        consulta le informazioni dei
                        pazienti e carica i referti
                        diagnostici.
                    </p>
                    <Link
                        to="/medico/appuntamenti"
                        className="btn btn-primary"
                    >
                        <CalendarDays size={20} />
                        Visualizza appuntamenti
                    </Link>
                </div>
                <div className="dashboard-benvenuto-icona">
                    <Stethoscope
                        size={96}
                        strokeWidth={1.4}
                        aria-hidden="true"
                    />
                </div>
            </section>


            {/* Caricamento della dashboard */}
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


                    {/* Prossimo appuntamento */}
                    <section className="card dashboard-appuntamento">
                        <div className="dashboard-sezione-titolo">
                            <h2>Prossimo appuntamento</h2>
                            <CalendarCheck size={24} />
                        </div>
                        {prossimoAppuntamento ? (
                            <>
                                <div className="dashboard-appuntamento-dati">
                                    <h3>
                                        {
                                            nomiEsami.get(
                                                prossimoAppuntamento.id_esame
                                            ) ||
                                            `Esame n. ${prossimoAppuntamento.id_esame}`
                                        }
                                    </h3>
                                    <div className="dashboard-appuntamento-info">
                                        <UserRound size={20} />
                                        <span>
                                            {
                                                nomiPazienti.get(
                                                    prossimoAppuntamento.id_paziente
                                                ) ||
                                                `Paziente n. ${prossimoAppuntamento.id_paziente}`
                                            }
                                        </span>
                                    </div>
                                    <div className="dashboard-appuntamento-info">
                                        <CalendarDays size={20} />
                                        <span>
                                            {
                                                formattaData(
                                                    prossimoAppuntamento.data_appuntamento
                                                )
                                            }
                                        </span>
                                    </div>
                                    <div className="dashboard-appuntamento-info">
                                        <Clock size={20} />
                                        <span>
                                            {
                                                formattaOra(
                                                    prossimoAppuntamento.ora_inizio
                                                )
                                            }
                                            {" - "}
                                            {
                                                formattaOra(
                                                    prossimoAppuntamento.ora_fine
                                                )
                                            }
                                        </span>
                                    </div>
                                    <div>
                                        <StatoPrenotazione
                                            stato={
                                                prossimoAppuntamento.stato
                                            }
                                        />
                                    </div>
                                </div>
                                <Link
                                    to="/medico/appuntamenti"
                                    className="btn btn-outline"
                                >
                                    Visualizza appuntamenti
                                    <ArrowRight size={18} />
                                </Link>
                            </>
                        ) : (
                            <div className="dashboard-appuntamento-vuoto">
                                <CalendarDays size={44} />
                                <h3>
                                    Nessun appuntamento in programma
                                </h3>
                                <p>
                                    Non risultano appuntamenti
                                    futuri confermati.
                                </p>
                            </div>
                        )}
                    </section>


                    {/* Appuntamenti della giornata */}
                    <section className="card">
                        <div className="dashboard-sezione-titolo">
                            <h2>Appuntamenti di oggi</h2>
                            <CalendarDays size={24} />
                        </div>
                        <p className="dashboard-data-odierna">
                            {formattaData(oggi)}
                        </p>
                        {appuntamentiOggi.length === 0 ? (

                            <div className="dashboard-appuntamento-vuoto">
                                <CalendarDays size={40} />
                                <h3>
                                    Nessun appuntamento previsto
                                </h3>
                                <p>
                                    Non risultano appuntamenti
                                    non annullati per oggi.
                                </p>
                            </div>
                        ) : (
                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">Orario</th>
                                            <th scope="col">Paziente</th>
                                            <th scope="col">Esame</th>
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
                                                            nomiPazienti.get(
                                                                prenotazione.id_paziente
                                                            ) ||
                                                            `Paziente n. ${prenotazione.id_paziente}`
                                                        }
                                                    </td>
                                                    <td>
                                                        {
                                                            nomiEsami.get(
                                                                prenotazione.id_esame
                                                            ) ||
                                                            `Esame n. ${prenotazione.id_esame}`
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
                                to="/medico/appuntamenti"
                                className="btn btn-outline"
                            >
                                Tutti gli appuntamenti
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