import {
    useState,
    useEffect,
} from "react";

import { Link } from "react-router-dom";
import {
    CalendarDays,
    CalendarCheck,
    CalendarX,
    CircleCheck,
    FileText,
    Search,
    RotateCcw,
    Clock,
    ArrowRight,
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
    formattaData,
    formattaOra,
    dataOraAppuntamento,
    dataOdierna,
} from "../../utils/formattazione";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";
import StatoPrenotazione from "../../components/statoprenotazione";


function Appuntamenti() {

    const {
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


    /* Filtri di ricerca */
    const [ricerca, setRicerca] =
        useState("");
    const [filtroData, setFiltroData] =
        useState("");
    const [filtroStato, setFiltroStato] =
        useState("TUTTE");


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


                /* Recupero delle prenotazioni */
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


    /* Associazione dei nominativi dei pazienti */
    const nomiPazienti = new Map(

        pazienti.map(paziente => [

            paziente.id_paziente,
            [paziente.nome, paziente.cognome]
                .filter(Boolean)
                .join(" "),
        ])
    );


    /* Associazione dei nomi degli esami */
    const nomiEsami = new Map(

        esami.map(esame => [

            esame.id_esame,
            esame.nome,
        ])
    );


    /* Completamento delle informazioni */
    const appuntamentiCompleti = prenotazioni.map(

        prenotazione => ({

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
        })
    );


    /* Statistiche degli appuntamenti */
    const statistiche = [

        {
            titolo: "Appuntamenti totali",
            valore: prenotazioni.length,
            icona: CalendarDays,
            colore: "totale",
        },
        {
            titolo: "Confermati",
            valore: prenotazioni.filter(
                p => p.stato === "CONFERMATA"
            ).length,
            icona: CalendarCheck,
            colore: "confermate",
        },
        {
            titolo: "Completati",
            valore: prenotazioni.filter(
                p => p.stato === "COMPLETATA"
            ).length,
            icona: CircleCheck,
            colore: "completate",
        },
        {
            titolo: "Annullati",
            valore: prenotazioni.filter(
                p => p.stato === "ANNULLATA"
            ).length,
            icona: CalendarX,
            colore: "annullate",
        },
    ];


    /* Normalizzazione del testo di ricerca */
    const testoRicerca =
        ricerca.trim().toLowerCase();
    const appuntamentiFiltrati =
        appuntamentiCompleti
            .filter(appuntamento => {

                const corrispondeRicerca =
                    appuntamento.nomePaziente
                        .toLowerCase()
                        .includes(testoRicerca)
                    ||
                    appuntamento.nomeEsame
                        .toLowerCase()
                        .includes(testoRicerca);
                const corrispondeData =
                    !filtroData ||
                    appuntamento.data_appuntamento ===
                        filtroData;
                const corrispondeStato =
                    filtroStato === "TUTTE" ||
                    appuntamento.stato === filtroStato;

                return (

                    corrispondeRicerca &&
                    corrispondeData &&
                    corrispondeStato
                );
            })

            .sort((a, b) => {

                const dataA =
                    dataOraAppuntamento(
                        a.data_appuntamento,
                        a.ora_inizio
                    );
                const dataB =
                    dataOraAppuntamento(
                        b.data_appuntamento,
                        b.ora_inizio
                    );
                return (

                    (dataA?.getTime() ?? 0) -
                    (dataB?.getTime() ?? 0)
                );
            });


    /* Verifica della presenza di filtri */
    const filtriAttivi =
        ricerca.trim() !== "" ||
        filtroData !== "" ||
        filtroStato !== "TUTTE";


    /* Azzeramento dei filtri */
    function azzeraFiltri() {

        setRicerca("");
        setFiltroData("");
        setFiltroStato("TUTTE");
    }


    /* Filtro rapido per la giornata corrente */
    function mostraOggi() {

        setRicerca("");
        setFiltroData(dataOdierna());
        setFiltroStato("TUTTE");

    }


    /* Interfaccia della pagina */
    return (

        <div className="dashboard">
            <div className="appuntamenti-intestazione">
                <div className="dashboard-titolo">
                    <h1>Appuntamenti</h1>
                    <p>
                        Consulta le prenotazioni
                        assegnate e organizza
                        le tue attività.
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


            {/* Caricamento dei dati */}
            {inCaricamento ? (

                <Caricamento
                    messaggio="Caricamento degli appuntamenti..."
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


                    {/* Filtri di ricerca */}
                    <section className="card">
                        <div className="appuntamenti-filtri">
                            <div className="form-group">
                                <label
                                    htmlFor="ricerca-appuntamenti"
                                    className="form-label"
                                >
                                    Cerca appuntamento
                                </label>
                                <div className="campo-ricerca">
                                    <Search
                                        size={20}
                                        aria-hidden="true"
                                    />
                                    <input
                                        id="ricerca-appuntamenti"
                                        type="search"
                                        className="form-control"
                                        placeholder="Paziente o esame..."
                                        value={ricerca}
                                        onChange={evento =>
                                            setRicerca(
                                                evento.target.value
                                            )
                                        }
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label
                                    htmlFor="data-appuntamenti"
                                    className="form-label"
                                >
                                    Data appuntamento
                                </label>
                                <input
                                    id="data-appuntamenti"
                                    type="date"
                                    className="form-control"
                                    value={filtroData}
                                    onChange={evento =>
                                        setFiltroData(
                                            evento.target.value
                                        )
                                    }
                                />
                            </div>
                            <div className="form-group">
                                <label
                                    htmlFor="stato-appuntamenti"
                                    className="form-label"
                                >
                                    Stato
                                </label>
                                <select
                                    id="stato-appuntamenti"
                                    className="form-control"
                                    value={filtroStato}
                                    onChange={evento =>
                                        setFiltroStato(
                                            evento.target.value
                                        )
                                    }
                                >
                                    <option value="TUTTE">
                                        Tutti
                                    </option>
                                    <option value="CONFERMATA">
                                        Confermati
                                    </option>
                                    <option value="COMPLETATA">
                                        Completati
                                    </option>
                                    <option value="ANNULLATA">
                                        Annullati
                                    </option>
                                </select>
                            </div>
                        </div>
                        <div className="appuntamenti-filtri-azioni">
                            <Pulsante
                                variante="outline"
                                onClick={mostraOggi}
                            >
                                <CalendarDays size={18} />
                                Oggi
                            </Pulsante>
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


                    {/* Risultati della ricerca */}
                    <p
                        className="appuntamenti-risultati"
                        aria-live="polite"
                    >
                        {appuntamentiFiltrati.length}
                        {" "}
                        {appuntamentiFiltrati.length === 1
                            ? "appuntamento trovato"
                            : "appuntamenti trovati"}
                    </p>

                    {/* Elenco degli appuntamenti */}
                    {appuntamentiFiltrati.length === 0 ? (

                        <section className="card dashboard-appuntamento-vuoto">
                            <CalendarDays size={48} />
                            <h3>
                                Nessun appuntamento trovato
                            </h3>
                            <p>
                                {filtriAttivi
                                    ? "Nessun appuntamento corrisponde ai filtri selezionati."
                                    : "Non risultano prenotazioni assegnate."}
                            </p>
                            {filtriAttivi && (

                                <Pulsante
                                    variante="outline"
                                    onClick={azzeraFiltri}
                                >
                                    Mostra tutti gli appuntamenti
                                </Pulsante>
                            )}
                        </section>
                    ) : (
                        <section className="card appuntamenti-tabella">
                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">ID</th>
                                            <th scope="col">Paziente</th>
                                            <th scope="col">Esame</th>
                                            <th scope="col">Data</th>
                                            <th scope="col">Orario</th>
                                            <th scope="col">Stato</th>
                                            <th scope="col">Azioni</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {appuntamentiFiltrati.map(
                                            appuntamento => (

                                                <tr
                                                    key={
                                                        appuntamento.id_prenotazione
                                                    }
                                                >
                                                    <td className="appuntamento-id">
                                                        #
                                                        {
                                                            appuntamento.id_prenotazione
                                                        }
                                                    </td>
                                                    <td className="appuntamento-paziente">

                                                        {
                                                            appuntamento.nomePaziente
                                                        }
                                                    </td>
                                                    <td>

                                                        {
                                                            appuntamento.nomeEsame
                                                        }
                                                    </td>
                                                    <td className="appuntamento-data">

                                                        {
                                                            formattaData(
                                                                appuntamento.data_appuntamento
                                                            )
                                                        }
                                                    </td>
                                                    <td>

                                                        <span className="appuntamento-orario">
                                                            <Clock size={16} />
                                                            {
                                                                formattaOra(
                                                                    appuntamento.ora_inizio
                                                                )
                                                            }
                                                            {" - "}
                                                            {
                                                                formattaOra(
                                                                    appuntamento.ora_fine
                                                                )
                                                            }
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <StatoPrenotazione
                                                            stato={
                                                                appuntamento.stato
                                                            }
                                                        />
                                                    </td>
                                                    <td>
                                                        {appuntamento.stato ===
                                                            "ANNULLATA" ? (

                                                            <span className="text-muted">
                                                                —
                                                            </span>
                                                        ) : (
                                                            <Link
                                                                to={
                                                                    "/medico/referti" +
                                                                    `?id_prenotazione=${appuntamento.id_prenotazione}`
                                                                }
                                                                className="btn btn-outline appuntamento-azione"
                                                            >
                                                                <FileText size={17} />
                                                                {appuntamento.stato ===
                                                                    "COMPLETATA"
                                                                    ? "Consulta"
                                                                    : "Referto"}
                                                            </Link>
                                                        )}
                                                    </td>
                                                </tr>
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}


                    {/* Informazioni operative */}
                    <section className="appuntamenti-nota">
                        <Info
                            size={24}
                            aria-hidden="true"
                        />
                        <div>
                            <h3>
                                Gestione delle prenotazioni
                            </h3>
                            <p>
                                Gli appuntamenti vengono
                                assegnati automaticamente
                                dal sistema in base alle
                                competenze e alle disponibilità
                                dei medici.

                                Il completamento della
                                prestazione avviene attraverso
                                il caricamento del relativo
                                referto.
                            </p>
                            <Link
                                to="/medico/referti"
                                className="btn btn-outline"
                            >
                                Gestione referti
                                <ArrowRight size={18} />
                            </Link>
                        </div>
                    </section>
                </>
            )}
        </div>
    );
}

export default Appuntamenti;