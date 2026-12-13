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
    FileText,
    UserRound,
    Clock,
    ArrowRight,
    RotateCcw,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import {
    recuperaMiePrenotazioni,
} from "../../services/prenotazioni";

import {
    recuperaEsami,
} from "../../services/esami";

import {
    formattaData,
    formattaOra,
    dataOraAppuntamento,
} from "../../utils/formattazione";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";
import StatoPrenotazione from "../../components/statoprenotazione";


/* Collegamenti rapidi */
const collegamentiRapidi = [

    {
        titolo: "Le mie prenotazioni",
        descrizione:
            "Consulta e gestisci i tuoi appuntamenti.",
        percorso: "/paziente/prenotazioni",
        icona: CalendarDays,
    },
    {
        titolo: "I miei referti",
        descrizione:
            "Consulta e scarica i referti disponibili.",
        percorso: "/paziente/referti",
        icona: FileText,
    },
    {
        titolo: "Il mio profilo",
        descrizione:
            "Visualizza le tue informazioni personali.",
        percorso: "/paziente/profilo",
        icona: UserRound,
    },
];


/* Dashboard del paziente */
function Dashboard() {

    const {
        utente,
        token,
        logout,
    } = useAutenticazione();
    const [prenotazioni, setPrenotazioni] =
        useState([]);
    const [esami, setEsami] =
        useState([]);
    const [inCaricamento, setInCaricamento] =
        useState(true);
    const [errore, setErrore] =
        useState("");
    const [tentativo, setTentativo] =
        useState(0);


    /* Recupero dei dati dal backend */
    useEffect(() => {

        const controller = new AbortController();
        async function caricaDati() {

            setInCaricamento(true);
            setErrore("");
            try {

                const [
                    datiPrenotazioni,
                    datiEsami,
                ] = await Promise.all([

                    recuperaMiePrenotazioni(
                        token,
                        controller.signal
                    ),
                    recuperaEsami(
                        controller.signal
                    ),
                ]);


                if (!controller.signal.aborted) {

                    setPrenotazioni(datiPrenotazioni);
                    setEsami(datiEsami);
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


    /* Associazione tra esami e identificativi */
    const nomiEsami = new Map(

        esami.map(esame => [

            esame.id_esame,
            esame.nome,
        ])
    );


    /* Calcolo delle statistiche */
    const totale = prenotazioni.length;
    const confermate = prenotazioni.filter(

        prenotazione =>
            prenotazione.stato === "CONFERMATA"
    ).length;
    const completate = prenotazioni.filter(

        prenotazione =>
            prenotazione.stato === "COMPLETATA"
    ).length;
    const annullate = prenotazioni.filter(

        prenotazione =>
            prenotazione.stato === "ANNULLATA"
    ).length;


    /* Configurazione delle schede statistiche */

    const statistiche = [

        {
            titolo: "Prenotazioni totali",
            valore: totale,
            icona: CalendarDays,
            colore: "totale",
        },
        {
            titolo: "Confermate",
            valore: confermate,
            icona: CalendarCheck,
            colore: "confermate",
        },
        {
            titolo: "Completate",
            valore: completate,
            icona: CircleCheck,
            colore: "completate",
        },
        {
            titolo: "Annullate",
            valore: annullate,
            icona: CalendarX,
            colore: "annullate",
        },
    ];


    /* Ricerca del prossimo appuntamento */
    const adesso = new Date();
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
    const prossimoAppuntamento =
        appuntamentiFuturi[0] || null;
    return (

        <div className="dashboard">
            <div className="dashboard-titolo">
                <h1>Dashboard</h1>
                <p>
                    Riepilogo della tua area personale.
                </p>
            </div>

            {/* Messaggio di benvenuto */}
            <section className="dashboard-benvenuto">
                <div>
                    <h2>
                        Ciao, {utente.nome}!
                    </h2>
                    <p>
                        Gestisci i tuoi appuntamenti,
                        prenota nuovi esami e consulta
                        i tuoi referti direttamente online.
                    </p>
                    <Link
                        to="/paziente/nuova-prenotazione"
                        className="btn btn-primary"
                    >
                        <CalendarPlus size={20} />
                        Prenota un esame
                    </Link>
                </div>
                <div className="dashboard-benvenuto-icona">
                    <CalendarCheck
                        size={96}
                        strokeWidth={1.4}
                        aria-hidden="true"
                    />
                </div>
            </section>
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
                    <section className="dashboard-statistiche">
                        {statistiche.map(statistica => {

                            const Icona = statistica.icona;
                            return (

                                <article
                                    key={statistica.titolo}
                                    className={
                                        "card dashboard-statistica"
                                    }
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
                                    <strong
                                        className="dashboard-statistica-valore"
                                    >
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
                                    to="/paziente/prenotazioni"
                                    className="btn btn-outline"
                                >
                                    Visualizza prenotazioni
                                    <ArrowRight size={18} />
                                </Link>
                            </>
                        ) : (

                            <div className="dashboard-appuntamento-vuoto">
                                <CalendarDays
                                    size={44}
                                    aria-hidden="true"
                                />
                                <h3>
                                    Nessun appuntamento in programma
                                </h3>
                                <p>
                                    Non hai prenotazioni confermate
                                    per i prossimi giorni.
                                </p>
                                <Link
                                    to="/paziente/nuova-prenotazione"
                                    className="btn btn-primary"
                                >
                                    <CalendarPlus size={18} />
                                    Prenota un esame
                                </Link>
                            </div>
                        )}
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