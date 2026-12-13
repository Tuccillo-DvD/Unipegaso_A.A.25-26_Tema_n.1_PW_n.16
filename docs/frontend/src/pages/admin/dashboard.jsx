import {
    useState,
    useEffect,
} from "react";

import { Link } from "react-router-dom";
import {
    Users,
    UserCheck,
    UserX,
    Contact,
    ShieldCheck,
    Stethoscope,
    UserRound,
    ClipboardList,
    PieChart,
    Clock,
    RotateCcw,
    ArrowRight,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import {
    recuperaUtenti,
} from "../../services/utenti";

import {
    formattaData,
} from "../../utils/formattazione";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";


/* Configurazione dei ruoli */
const RUOLI = [

    {
        valore: "PAZIENTE",
        titolo: "Pazienti",
        colore: "#087e8b",
        icona: UserRound,
    },
    {
        valore: "MEDICO",
        titolo: "Medici",
        colore: "#2563eb",
        icona: Stethoscope,
    },
    {
        valore: "SEGRETERIA",
        titolo: "Segreteria",
        colore: "#d97706",
        icona: ClipboardList,
    },
    {
        valore: "ADMIN",
        titolo: "Amministratori",
        colore: "#16324f",
        icona: ShieldCheck,
    },
];


/* Formattazione del ruolo */
function formattaRuolo(ruolo) {

    const etichette = {
        PAZIENTE: "Paziente",
        MEDICO: "Medico",
        SEGRETERIA: "Segreteria",
        ADMIN: "Amministratore",
    };
    return etichette[ruolo] || ruolo;
}


/* Formattazione delle percentuali */
function formattaPercentuale(valore) {

    return valore.toLocaleString("it-IT", {
        maximumFractionDigits: 2,
    }) + "%";
}


/* Grafico della distribuzione degli utenti */
function GraficoRuoli({ distribuzione, totale }) {

    let percentualeCumulativa = 0;
    const segmenti = distribuzione
        .filter(elemento => elemento.numero > 0)
        .map(elemento => {

            const inizio = percentualeCumulativa;
            percentualeCumulativa +=
                elemento.percentuale;
            return (

                `${elemento.colore} ` +
                `${inizio}% ` +
                `${percentualeCumulativa}%`
            );
        });
    const sfondo = totale > 0
        ? `conic-gradient(${segmenti.join(", ")})`
        : "var(--color-border)";
    return (

        <div className="admin-distribuzione">


            {/* Grafico ad anello */}
            <div className="admin-grafico-contenitore">
                <div
                    className="admin-grafico"
                    style={{ background: sfondo }}
                    role="img"
                    aria-label={
                        distribuzione.map(elemento =>
                            `${elemento.titolo}: ${elemento.numero}`
                        ).join(", ")
                    }
                >
                    <div className="admin-grafico-centro">
                        <strong>{totale}</strong>
                        <span>Utenti totali</span>
                    </div>
                </div>
            </div>


            {/* Legenda del grafico */}
            <div className="admin-legenda">
                {distribuzione.map(elemento => {

                    const Icona = elemento.icona;
                    return (

                        <div
                            key={elemento.valore}
                            className="admin-legenda-elemento"
                        >
                            <div
                                className="admin-legenda-icona"
                                style={{
                                    color: elemento.colore,
                                }}
                            >
                                <Icona size={24} />
                            </div>
                            <div className="admin-legenda-dati">
                                <div className="admin-legenda-titolo">
                                    <strong>
                                        {elemento.titolo}
                                    </strong>
                                    <span>
                                        {elemento.numero}
                                        {" — "}
                                        {
                                            formattaPercentuale(
                                                elemento.percentuale
                                            )
                                        }
                                    </span>
                                </div>
                                <div
                                    className="admin-barra"
                                    aria-hidden="true"
                                >
                                    <div
                                        className="admin-barra-valore"
                                        style={{

                                            width:
                                                `${elemento.percentuale}%`,
                                            backgroundColor:
                                                elemento.colore,
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}


/* Dashboard amministratore */
function Dashboard() {

    const {
        utente,
        token,
        logout,
    } = useAutenticazione();


    /* Stato dei dati */
    const [utenti, setUtenti] = useState([]);
    const [inCaricamento, setInCaricamento] =
        useState(true);
    const [errore, setErrore] = useState("");
    const [tentativo, setTentativo] = useState(0);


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


    /* Calcolo delle statistiche generali */
    const totaleUtenti = utenti.length;
    const utentiAttivi = utenti.filter(

        elemento => elemento.attivo
    ).length;
    const utentiInattivi = utenti.filter(

        elemento => !elemento.attivo
    ).length;
    const personaleCentro = utenti.filter(

        elemento =>
            elemento.ruolo === "MEDICO" ||
            elemento.ruolo === "SEGRETERIA" ||
            elemento.ruolo === "ADMIN"
    ).length;


    /* Distribuzione degli utenti per ruolo */
    const distribuzione = RUOLI.map(ruolo => {

        const numero = utenti.filter(

            elemento =>
                elemento.ruolo === ruolo.valore
        ).length;
        const percentuale = totaleUtenti > 0
            ? numero / totaleUtenti * 100
            : 0;
        return {
            ...ruolo,
            numero,
            percentuale,
        };
    });


    /* Gestione di eventuali ruoli non riconosciuti */
    const numeroAltriRuoli = utenti.filter(

        elemento => !RUOLI.some(

            ruolo => ruolo.valore === elemento.ruolo
        )
    ).length;

    if (numeroAltriRuoli > 0) {

        distribuzione.push({

            valore: "ALTRO",
            titolo: "Altri ruoli",
            colore: "#64748b",
            icona: Users,
            numero: numeroAltriRuoli,
            percentuale:
                numeroAltriRuoli / totaleUtenti * 100,
        });
    }


    /* Percentuale degli account attivi */
    const percentualeAttivi = totaleUtenti > 0
        ? utentiAttivi / totaleUtenti * 100
        : 0;


    /* Ultimi cinque utenti registrati */
    const ultimiUtenti = utenti
        .filter(elemento =>
            elemento.data_creazione &&
            Number.isFinite(
                Date.parse(elemento.data_creazione)
            )
        )
        .sort((a, b) =>
            Date.parse(b.data_creazione) -
            Date.parse(a.data_creazione)
            ||
            b.id_utente - a.id_utente
        )
        .slice(0, 5);


    /* Configurazione degli indicatori */
    const statistiche = [

        {
            titolo: "Utenti registrati",
            valore: totaleUtenti,
            icona: Users,
            colore: "totale",
        },
        {
            titolo: "Account attivi",
            valore: utentiAttivi,
            icona: UserCheck,
            colore: "completate",
        },
        {
            titolo: "Account non attivi",
            valore: utentiInattivi,
            icona: UserX,
            colore: "annullate",
        },
        {
            titolo: "Personale del centro",
            valore: personaleCentro,
            icona: Contact,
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
                    <h1>Dashboard amministratore</h1>
                    <p>
                        Panoramica degli utenti registrati
                        nella piattaforma.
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
                        Consulta gli utenti registrati,
                        la distribuzione dei ruoli e
                        lo stato degli account.
                    </p>
                    <Link
                        to="/admin/utenti"
                        className="btn btn-primary"
                    >
                        <Users size={20} />
                        Consulta utenti
                    </Link>
                </div>
                <div className="dashboard-benvenuto-icona">
                    <ShieldCheck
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

                    {/* Statistiche generali */}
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


                    {/* Distribuzione degli utenti */}
                    <section className="card admin-distribuzione-card">
                        <div className="dashboard-sezione-titolo">
                            <h2>Distribuzione per ruolo</h2>
                            <PieChart size={24} />
                        </div>
                        <p className="text-muted">
                            Composizione degli utenti registrati
                            nella piattaforma.
                        </p>
                        <GraficoRuoli
                            distribuzione={distribuzione}
                            totale={totaleUtenti}
                        />
                    </section>


                    {/* Stato complessivo degli account */}
                    <section className="card admin-stato-account">
                        <div className="dashboard-sezione-titolo">
                            <h2>Stato degli account</h2>
                            <UserCheck size={24} />
                        </div>
                        <div className="admin-stato-riepilogo">
                            <div>
                                <span className="text-muted">
                                    Percentuale di account attivi
                                </span>
                                <strong>
                                    {totaleUtenti > 0
                                        ? formattaPercentuale(
                                            percentualeAttivi
                                        )
                                        : "—"}
                                </strong>
                            </div>
                            <div className="admin-stato-numeri">
                                <span className="text-success">
                                    {utentiAttivi} attivi
                                </span>
                                <span className="text-danger">
                                    {utentiInattivi} non attivi
                                </span>
                            </div>
                        </div>
                        <div
                            className="admin-barra-account"
                            role="img"
                            aria-label={
                                `${utentiAttivi} account attivi, ` +
                                `${utentiInattivi} account non attivi`
                            }
                        >
                            <div
                                className="admin-barra-attivi"
                                style={{
                                    width: `${percentualeAttivi}%`,
                                }}
                            />
                            {totaleUtenti > 0 && (

                                <div
                                    className="admin-barra-inattivi"
                                    style={{
                                        width:
                                            `${100 - percentualeAttivi}%`,
                                    }}
                                />
                            )}
                        </div>
                    </section>


                    {/* Ultimi utenti registrati */}
                    <section className="card admin-utenti-recenti">
                        <div className="dashboard-sezione-titolo">
                            <h2>Ultimi utenti registrati</h2>
                            <Clock size={24} />
                        </div>
                        {ultimiUtenti.length === 0 ? (

                            <div className="dashboard-appuntamento-vuoto">
                                <Users size={44} />
                                <h3>
                                    Nessun utente da visualizzare
                                </h3>
                                <p>
                                    Non risultano registrazioni
                                    con una data valida.
                                </p>
                            </div>
                        ) : (

                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">ID</th>
                                            <th scope="col">Utente</th>
                                            <th scope="col">Ruolo</th>
                                            <th scope="col">Registrazione</th>
                                            <th scope="col">Stato</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {ultimiUtenti.map(elemento => (

                                            <tr key={elemento.id_utente}>
                                                <td className="text-muted">
                                                    #{elemento.id_utente}
                                                </td>
                                                <td>
                                                    <strong>
                                                        {elemento.nome}
                                                        {" "}
                                                        {elemento.cognome}
                                                    </strong>
                                                </td>
                                                <td>
                                                    {
                                                        formattaRuolo(
                                                            elemento.ruolo
                                                        )
                                                    }
                                                </td>
                                                <td>
                                                    {
                                                        formattaData(
                                                            elemento.data_creazione
                                                        )
                                                    }
                                                </td>
                                                <td>
                                                    <span
                                                        className={

                                                            elemento.attivo
                                                                ? "badge badge-completed"
                                                                : "badge badge-cancelled"
                                                        }
                                                    >
                                                        {elemento.attivo
                                                            ? "Attivo"
                                                            : "Non attivo"}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        <div className="dashboard-tabella-azioni">
                            <Link
                                to="/admin/utenti"
                                className="btn btn-outline"
                            >
                                Tutti gli utenti
                                <ArrowRight size={18} />
                            </Link>
                        </div>
                    </section>
                </>
            )}


            {/* Informazioni sulle autorizzazioni */}
            <section className="appuntamenti-nota">
                <ShieldCheck
                    size={26}
                    aria-hidden="true"
                />
                <div>
                    <h3>Area amministrativa</h3>
                    <p>
                        Questa area consente la consultazione
                        degli utenti e delle statistiche
                        generali della piattaforma.

                        Non sono previste operazioni
                        di modifica o eliminazione degli account.
                    </p>
                </div>
            </section>
        </div>
    );
}
export default Dashboard;