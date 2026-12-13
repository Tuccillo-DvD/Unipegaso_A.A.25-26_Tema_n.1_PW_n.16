import {
    useState,
    useEffect,
} from "react";

import { Link } from "react-router-dom";
import {
    CalendarDays,
    CalendarCheck,
    CalendarClock,
    Clock,
    Timer,
    RotateCcw,
    Search,
    Info,
    ArrowRight,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import {
    recuperaTurni,
} from "../../services/turni";

import {
    formattaData,
    formattaOra,
    dataOraAppuntamento,
    dataOdierna,
} from "../../utils/formattazione";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";


/* Conversione dell'orario in secondi */
function orarioInSecondi(orario) {

    const [ore, minuti, secondi = 0] =
        orario.split(":").map(Number);
    return (
        ore * 3600 +
        minuti * 60 +
        secondi
    );
}


/* Calcolo della durata del turno in minuti */
function durataTurno(turno) {

    return (

        orarioInSecondi(turno.ora_fine) -
        orarioInSecondi(turno.ora_inizio)
    ) / 60;
}


/* Formattazione della durata */
function formattaDurata(minutiTotali) {

    const totale = Math.round(minutiTotali);
    const ore = Math.floor(totale / 60);
    const minuti = totale % 60;
    if (minuti === 0) {

        return `${ore} h`;
    }
    if (ore === 0) {

        return `${minuti} min`;
    }
    return `${ore} h ${minuti} min`;
}


/* Determinazione dello stato temporale */
function determinaStatoTurno(turno, adesso) {

    const inizio = dataOraAppuntamento(
        turno.data_turno,
        turno.ora_inizio
    );
    const fine = dataOraAppuntamento(
        turno.data_turno,
        turno.ora_fine
    );
    if (!inizio || !fine) {

        return "NON_DISPONIBILE";
    }
    if (fine <= adesso) {

        return "TERMINATO";
    }
    if (inizio <= adesso) {

        return "IN_CORSO";
    }
    return "PROGRAMMATO";
}


/* Componente per lo stato del turno */
function StatoTurno({ stato }) {

    const configurazione = {

        PROGRAMMATO: {
            titolo: "Programmato",
            classe: "turno-programmato",
        },
        IN_CORSO: {
            titolo: "In corso",
            classe: "turno-in-corso",
        },
        TERMINATO: {
            titolo: "Terminato",
            classe: "turno-terminato",
        },
        NON_DISPONIBILE: {
            titolo: "Non disponibile",
            classe: "turno-terminato",
        },
    };
    const elemento =
        configurazione[stato] ||
        configurazione.NON_DISPONIBILE;
    return (

        <span className={`badge ${elemento.classe}`}>
            {elemento.titolo}
        </span>
    );
}


/* Pagina dei turni del medico */
function Turni() {

    const {
        utente,
        token,
        logout,
    } = useAutenticazione();
    const idMedico = utente.id_utente;


    /* Stato dei dati */
    const [turni, setTurni] =
        useState([]);
    const [inCaricamento, setInCaricamento] =
        useState(true);
    const [errore, setErrore] =
        useState("");
    const [tentativo, setTentativo] =
        useState(0);


    /* Filtri del modulo */
    const [filtroDal, setFiltroDal] =
        useState(dataOdierna);
    const [filtroAl, setFiltroAl] =
        useState("");
    const [erroreFiltri, setErroreFiltri] =
        useState("");


    /* Filtri effettivamente applicati */
    const [dalApplicato, setDalApplicato] =
        useState(dataOdierna);
    const [alApplicato, setAlApplicato] =
        useState("");


    /* Aggiornamento temporale degli stati */
    const [adesso, setAdesso] =
        useState(() => new Date());
    useEffect(() => {

        const intervallo = setInterval(() => {

            setAdesso(new Date());
        }, 60000);
        return () => clearInterval(intervallo);
    }, []);


    /* Recupero dei turni dal backend */
    useEffect(() => {

        const controller = new AbortController();
        async function caricaTurni() {

            setInCaricamento(true);
            setErrore("");
            try {

                const dati = await recuperaTurni(

                    token,
                    idMedico,
                    dalApplicato,
                    controller.signal
                );
                if (controller.signal.aborted) {
                    return;
                }
                setTurni(

                    dati.filter(turno =>
                        String(turno.id_medico) ===
                        String(idMedico)
                    )
                );
                setAdesso(new Date());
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
        caricaTurni();
        return () => controller.abort();
    }, [

        token,
        idMedico,
        logout,
        dalApplicato,
        tentativo,
    ]);


    /* Applicazione del limite temporale superiore */
    const turniFiltrati = turni
        .filter(turno =>
            turno.data_turno >= dalApplicato &&
            (
                !alApplicato ||
                turno.data_turno <= alApplicato
            )
        )
        .sort((a, b) => {

            const dataA =
                `${a.data_turno}T${a.ora_inizio}`;
            const dataB =
                `${b.data_turno}T${b.ora_inizio}`;
            return dataA.localeCompare(dataB);
        });


    /* Turni non ancora terminati */
    const turniProgrammati =
        turniFiltrati.filter(turno => {

            const stato =
                determinaStatoTurno(turno, adesso);
            return (

                stato === "PROGRAMMATO" ||
                stato === "IN_CORSO"
            );
        });


    /* Calcolo delle ore programmate */
    const minutiProgrammati =
        turniProgrammati.reduce(

            (totale, turno) =>
                totale + durataTurno(turno),
            0
        );


    /* Durata media dei turni programmati */
    const durataMedia =
        turniProgrammati.length > 0
            ? minutiProgrammati /
                turniProgrammati.length
            : 0;


    /* Turni della giornata corrente */
    const oggi = dataOdierna();
    const turniOggi =
        turniFiltrati.filter(

            turno => turno.data_turno === oggi
        ).length;


    /* Individuazione del prossimo turno */
    const prossimoTurno =
        turniProgrammati.find(

            turno =>
                determinaStatoTurno(
                    turno,
                    adesso
                ) === "PROGRAMMATO"
        ) || null;

    /* Configurazione delle statistiche */
    const statistiche = [

        {
            titolo: "Turni programmati",
            valore: turniProgrammati.length,
            icona: CalendarDays,
            colore: "totale",
        },
        {
            titolo: "Ore programmate",
            valore: formattaDurata(
                minutiProgrammati
            ),
            icona: Clock,
            colore: "confermate",
        },
        {
            titolo: "Turni oggi",
            valore: turniOggi,
            icona: CalendarCheck,
            colore: "completate",
        },
        {
            titolo: "Durata media",
            valore: formattaDurata(
                durataMedia
            ),
            icona: Timer,
            colore: "pazienti",
        },
    ];


    /* Applicazione dei filtri */
    function applicaFiltri(evento) {

        evento.preventDefault();
        setErroreFiltri("");
        if (!filtroDal) {

            setErroreFiltri(
                "Seleziona la data iniziale."
            );
            return;
        }
        if (

            filtroAl &&
            filtroAl < filtroDal
        ) {

            setErroreFiltri(

                "La data finale non può essere " +
                "precedente alla data iniziale."
            );
            return;
        }
        setDalApplicato(filtroDal);
        setAlApplicato(filtroAl);
    }


    /* Ripristino dei filtri */
    function azzeraFiltri() {

        const data = dataOdierna();
        setFiltroDal(data);
        setFiltroAl("");
        setDalApplicato(data);
        setAlApplicato("");
        setErroreFiltri("");
    }


    /* Interfaccia della pagina */
    return (

        <div className="dashboard">
            <div className="appuntamenti-intestazione">
                <div className="dashboard-titolo">
                    <h1>I miei turni</h1>
                    <p>
                        Consulta i tuoi orari di lavoro.
                    </p>
                </div>
                <Pulsante
                    variante="outline"
                    disabilitato={inCaricamento}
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


            {/* Filtri temporali */}
            <form
                className="card turni-filtri"
                onSubmit={applicaFiltri}
            >
                <div className="dashboard-sezione-titolo">
                    <h2>Filtra turni</h2>
                    <CalendarDays size={24} />
                </div>
                <div className="turni-filtri-date">
                    <div className="form-group">
                        <label
                            htmlFor="turni-dal"
                            className="form-label"
                        >
                            Dal
                        </label>
                        <input
                            id="turni-dal"
                            type="date"
                            className="form-control"
                            value={filtroDal}
                            disabled={inCaricamento}
                            required
                            onChange={evento =>
                                setFiltroDal(
                                    evento.target.value
                                )
                            }
                        />
                    </div>
                    <div className="form-group">
                        <label
                            htmlFor="turni-al"
                            className="form-label"
                        >
                            Al (facoltativo)
                        </label>
                        <input
                            id="turni-al"
                            type="date"
                            className="form-control"
                            min={filtroDal}
                            value={filtroAl}
                            disabled={inCaricamento}
                            onChange={evento =>
                                setFiltroAl(
                                    evento.target.value
                                )
                            }
                        />
                    </div>
                </div>
                {erroreFiltri && (

                    <Messaggio tipo="danger">
                        {erroreFiltri}
                    </Messaggio>
                )}
                <div className="turni-filtri-azioni">
                    <Pulsante
                        tipo="submit"
                        disabilitato={inCaricamento}
                    >
                        <Search size={18} />
                        Applica filtri
                    </Pulsante>
                    <Pulsante
                        variante="outline"
                        disabilitato={inCaricamento}
                        onClick={azzeraFiltri}
                    >
                        <RotateCcw size={18} />
                        Azzera filtri
                    </Pulsante>
                </div>
            </form>


            {/* Caricamento dei dati */}
            {inCaricamento ? (

                <Caricamento
                    messaggio="Caricamento dei turni..."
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
                    <p className="turni-risultati">
                        Turni dal
                        {" "}
                        {formattaData(dalApplicato)}
                        {alApplicato && (
                            <>
                                {" al "}
                                {formattaData(alApplicato)}
                            </>
                        )}
                    </p>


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


                    {/* Prossimo turno */}
                    <section className="card prossimo-turno">
                        <div className="dashboard-sezione-titolo">
                            <h2>Prossimo turno</h2>
                            <CalendarClock size={26} />
                        </div>
                        {prossimoTurno ? (

                            <div className="prossimo-turno-dati">
                                <h3>
                                    {
                                        new Date(

                                            prossimoTurno.data_turno +
                                            "T00:00:00"
                                        ).toLocaleDateString(

                                            "it-IT",
                                            {

                                                weekday: "long",
                                                day: "numeric",
                                                month: "long",
                                                year: "numeric",
                                            }
                                        )
                                    }
                                </h3>
                                <div>
                                    <Clock size={22} />
                                    <strong>
                                        {
                                            formattaOra(
                                                prossimoTurno.ora_inizio
                                            )
                                        }
                                        {" - "}
                                        {
                                            formattaOra(
                                                prossimoTurno.ora_fine
                                            )
                                        }
                                    </strong>
                                </div>
                                <p>
                                    Durata prevista:
                                    {" "}
                                    {
                                        formattaDurata(
                                            durataTurno(prossimoTurno)
                                        )
                                    }
                                </p>
                                <div>
                                    <StatoTurno
                                        stato="PROGRAMMATO"
                                    />
                                </div>
                            </div>
                        ) : (

                            <div className="dashboard-appuntamento-vuoto">
                                <CalendarClock size={44} />
                                <h3>
                                    Nessun prossimo turno
                                </h3>
                                <p>
                                    Non risultano turni futuri
                                    nell'intervallo selezionato.
                                </p>
                            </div>
                        )}
                    </section>


                    {/* Elenco dei turni */}
                    <section className="card turni-tabella">
                        <div className="dashboard-sezione-titolo">
                            <h2>Turni di lavoro</h2>
                            <CalendarDays size={24} />
                        </div>
                        <p
                            className="turni-risultati"
                            aria-live="polite"
                        >
                            {turniFiltrati.length}
                            {" "}
                            {turniFiltrati.length === 1
                                ? "turno trovato"
                                : "turni trovati"}
                        </p>
                        {turniFiltrati.length === 0 ? (

                            <div className="dashboard-appuntamento-vuoto">
                                <CalendarDays size={48} />
                                <h3>
                                    Nessun turno disponibile
                                </h3>
                                <p>
                                    Non risultano turni
                                    nell'intervallo selezionato.
                                </p>
                                <Pulsante
                                    variante="outline"
                                    onClick={azzeraFiltri}
                                >
                                    Azzera filtri
                                </Pulsante>
                            </div>
                        ) : (

                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">ID</th>
                                            <th scope="col">Data</th>
                                            <th scope="col">Giorno</th>
                                            <th scope="col">Inizio</th>
                                            <th scope="col">Fine</th>
                                            <th scope="col">Durata</th>
                                            <th scope="col">Stato</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {turniFiltrati.map(turno => (

                                            <tr
                                                key={turno.id_turno}
                                                className={

                                                    turno.data_turno === oggi
                                                        ? "turno-oggi"
                                                        : ""
                                                }
                                            >
                                                <td className="text-muted">
                                                    #{turno.id_turno}
                                                </td>
                                                <td>
                                                    {
                                                        formattaData(
                                                            turno.data_turno
                                                        )
                                                    }
                                                </td>
                                                <td className="turno-giorno">
                                                    {

                                                        new Date(

                                                            turno.data_turno +
                                                            "T00:00:00"
                                                        ).toLocaleDateString(

                                                            "it-IT",
                                                            {
                                                                weekday: "long",
                                                            }
                                                        )
                                                    }
                                                </td>
                                                <td className="dashboard-orario">
                                                    {
                                                        formattaOra(
                                                            turno.ora_inizio
                                                        )
                                                    }
                                                </td>
                                                <td className="dashboard-orario">
                                                    {
                                                        formattaOra(
                                                            turno.ora_fine
                                                        )
                                                    }
                                                </td>
                                                <td className="turno-durata">
                                                    {
                                                        formattaDurata(
                                                            durataTurno(turno)
                                                        )
                                                    }
                                                </td>
                                                <td>
                                                    <StatoTurno
                                                        stato={

                                                            determinaStatoTurno(

                                                                turno,
                                                                adesso
                                                            )
                                                        }
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            )}


            {/* Informazioni operative */}
            <section className="appuntamenti-nota">
                <Info
                    size={24}
                    aria-hidden="true"
                />
                <div>
                    <h3>
                        Organizzazione dei turni
                    </h3>
                    <p>        
                        Per eventuali variazioni degli
                        orari di lavoro, rivolgiti
                        al personale autorizzato.
                    </p>
                    <Link
                        to="/medico/appuntamenti"
                        className="btn btn-outline"
                    >
                        Consulta appuntamenti
                        <ArrowRight size={18} />
                    </Link>
                </div>
            </section>
        </div>
    );
}

export default Turni;