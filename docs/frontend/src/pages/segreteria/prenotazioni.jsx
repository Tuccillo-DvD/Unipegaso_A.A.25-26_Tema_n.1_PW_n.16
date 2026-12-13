import {
    useState,
    useEffect,
    useRef,
} from "react";

import { Link } from "react-router-dom";
import {
    CalendarDays,
    CalendarCheck,
    CalendarPlus,
    CalendarX,
    CircleCheck,
    Search,
    RotateCcw,
    Clock,
    ShieldCheck,
    LoaderCircle,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import {
    recuperaPrenotazioni,
    annullaPrenotazione,
} from "../../services/prenotazioni";

import {
    recuperaPazienti,
} from "../../services/utenti";

import {
    recuperaMedici,
} from "../../services/medici";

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


/* Configurazione iniziale dei filtri */
const FILTRI_INIZIALI = {
    data_appuntamento: "",
    id_paziente: "",
    id_medico: "",
    id_esame: "",
    stato: "",
};


/* Verifica delle condizioni di annullamento */
function puoAnnullare(prenotazione) {

    if (prenotazione.stato !== "CONFERMATA") {
        return false;
    }
    const inizio = dataOraAppuntamento(
        prenotazione.data_appuntamento,
        prenotazione.ora_inizio
    );
    return inizio !== null && inizio > new Date();
}


/* Recupero del nominativo del paziente */
function nomePaziente(prenotazione) {

    return [

        prenotazione.nome_paziente,
        prenotazione.cognome_paziente,
    ].filter(Boolean).join(" ")
        || `Paziente n. ${prenotazione.id_paziente}`;
}


/* Recupero del nominativo del medico */
function nomeMedico(prenotazione) {

    return [

        prenotazione.nome_medico,
        prenotazione.cognome_medico,
    ].filter(Boolean).join(" ")
        || `Medico n. ${prenotazione.id_medico}`;
}


/* Gestione delle prenotazioni - Segreteria */
function Prenotazioni() {

    const { token, logout } =
        useAutenticazione();


    /* Stato dei dati */
    const [prenotazioni, setPrenotazioni] =
        useState([]);
    const [pazienti, setPazienti] =
        useState([]);
    const [medici, setMedici] =
        useState([]);
    const [esami, setEsami] =
        useState([]);


    /* Stato dei cataloghi */
    const [cataloghiDisponibili, setCataloghiDisponibili] =
        useState({
            pazienti: false,
            medici: false,
            esami: false,
        });
    const [avvisoCataloghi, setAvvisoCataloghi] =
        useState("");


    /* Stato della pagina */
    const [inCaricamento, setInCaricamento] =
        useState(true);
    const [caricamentoCataloghi, setCaricamentoCataloghi] =
        useState(true);
    const [errore, setErrore] =
        useState("");
    const [tentativo, setTentativo] =
        useState(0);
    const [tentativoCataloghi, setTentativoCataloghi] =
        useState(0);


    /* Filtri di ricerca */
    const [filtri, setFiltri] =
        useState({ ...FILTRI_INIZIALI });
    const [filtriApplicati, setFiltriApplicati] =
        useState({ ...FILTRI_INIZIALI });
    const [ricerca, setRicerca] =
        useState("");


    /* Stato dell'annullamento */
    const [annullamentoAttivo, setAnnullamentoAttivo] =
        useState(null);
    const annullamentoInCorso = useRef(false);
    const [erroreOperazione, setErroreOperazione] =
        useState("");
    const [successo, setSuccesso] =
        useState("");
    const occupato = annullamentoAttivo !== null;


    /* Aggiornamento periodico delle condizioni temporali */
    const [, aggiornaOrologio] = useState(0);
    useEffect(() => {

        const intervallo = setInterval(() => {

            aggiornaOrologio(
                precedente => precedente + 1
            );
        }, 60000);
        return () => clearInterval(intervallo);
    }, []);


    /* Recupero dei cataloghi utilizzati nei filtri */
    useEffect(() => {

        const controller = new AbortController();
        async function caricaCataloghi() {

            setCaricamentoCataloghi(true);
            setAvvisoCataloghi("");
            try {

                const risultati =
                    await Promise.allSettled([

                        recuperaPazienti(
                            token,
                            controller.signal
                        ),
                        recuperaMedici(
                            controller.signal
                        ),
                        recuperaEsami(
                            controller.signal
                        ),
                    ]);
                if (controller.signal.aborted) {
                    return;
                }
                const [
                    risultatoPazienti,
                    risultatoMedici,
                    risultatoEsami,
                ] = risultati;
                if (
                    risultatoPazienti.status === "rejected" &&
                    risultatoPazienti.reason?.stato === 401
                ) {

                    logout();
                    return;
                }
                setPazienti(
                    risultatoPazienti.status === "fulfilled"
                        ? risultatoPazienti.value
                        : []
                );
                setMedici(
                    risultatoMedici.status === "fulfilled"
                        ? risultatoMedici.value
                        : []
                );
                setEsami(
                    risultatoEsami.status === "fulfilled"
                        ? risultatoEsami.value
                        : []
                );
                setCataloghiDisponibili({

                    pazienti:
                        risultatoPazienti.status === "fulfilled",
                    medici:
                        risultatoMedici.status === "fulfilled",
                    esami:
                        risultatoEsami.status === "fulfilled",
                });
                if (
                    risultati.some(
                        risultato =>
                            risultato.status === "rejected"
                    )
                ) {

                    setAvvisoCataloghi(

                        "Alcuni cataloghi non sono disponibili. " +
                        "I relativi filtri potrebbero essere " +
                        "temporaneamente disabilitati."
                    );
                }
            } finally {

                if (!controller.signal.aborted) {

                    setCaricamentoCataloghi(false);
                }
            }
        }
        caricaCataloghi();
        return () => controller.abort();
    }, [token, logout, tentativoCataloghi]);


    /* Recupero delle prenotazioni dal backend */
    useEffect(() => {

        const controller = new AbortController();
        async function caricaPrenotazioni() {

            setInCaricamento(true);
            setErrore("");
            try {

                const dati =
                    await recuperaPrenotazioni(

                        token,
                        filtriApplicati,
                        controller.signal
                    );
                if (!controller.signal.aborted) {

                    setPrenotazioni(dati);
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
        caricaPrenotazioni();
        return () => controller.abort();
    }, [

        token,
        logout,
        filtriApplicati,
        tentativo,
    ]);


    /* Modifica dei filtri del modulo */
    function modificaFiltro(evento) {

        const { name, value } = evento.target;
        setFiltri(precedenti => ({

            ...precedenti,
            [name]: value,
        }));
    }


    /* Applicazione dei filtri */
    function applicaFiltri(evento) {

        evento.preventDefault();
        setFiltriApplicati({ ...filtri });
    }


    /* Ripristino dei filtri */
    function azzeraFiltri() {

        setFiltri({ ...FILTRI_INIZIALI });
        setFiltriApplicati({ ...FILTRI_INIZIALI });
        setRicerca("");
    }


    /* Filtro rapido per la giornata corrente */
    function mostraOggi() {

        const nuoviFiltri = {

            ...FILTRI_INIZIALI,
            data_appuntamento: dataOdierna(),
        };
        setFiltri(nuoviFiltri);
        setFiltriApplicati(nuoviFiltri);
        setRicerca("");
    }


    /* Aggiornamento manuale */
    function aggiornaDati() {

        setTentativo(
            precedente => precedente + 1
        );
        setTentativoCataloghi(
            precedente => precedente + 1
        );
    }


    /* Ricerca locale per nominativo o ID */
    const testoRicerca =
        ricerca.trim().toLowerCase();
    const prenotazioniFiltrate = prenotazioni
        .filter(prenotazione => {

            const nominativo =
                nomePaziente(prenotazione)
                    .toLowerCase();
            const nominativoInverso =
                [

                    prenotazione.cognome_paziente,
                    prenotazione.nome_paziente,
                ].filter(Boolean)
                    .join(" ")
                    .toLowerCase();
            return (

                nominativo.includes(testoRicerca) ||
                nominativoInverso.includes(testoRicerca) ||
                String(prenotazione.id_prenotazione)
                    .includes(testoRicerca)
            );
        })
        .sort((a, b) => {

            return (

                b.data_appuntamento.localeCompare(
                    a.data_appuntamento
                )
                ||
                a.ora_inizio.localeCompare(
                    b.ora_inizio
                )
            );
        });


    /* Statistiche dei risultati visualizzati */
    const statistiche = [

        {
            titolo: "Prenotazioni totali",
            valore: prenotazioniFiltrate.length,
            icona: CalendarDays,
            colore: "totale",
        },
        {
            titolo: "Confermate",
            valore: prenotazioniFiltrate.filter(
                p => p.stato === "CONFERMATA"
            ).length,
            icona: CalendarCheck,
            colore: "confermate",
        },
        {
            titolo: "Completate",
            valore: prenotazioniFiltrate.filter(
                p => p.stato === "COMPLETATA"
            ).length,
            icona: CircleCheck,
            colore: "completate",
        },
        {
            titolo: "Annullate",
            valore: prenotazioniFiltrate.filter(
                p => p.stato === "ANNULLATA"
            ).length,
            icona: CalendarX,
            colore: "annullate",
        },
    ];


    /* Verifica dei filtri attivi */
    const filtriAttivi =
        ricerca.trim() !== "" ||
        Object.values(filtriApplicati).some(
            valore => valore !== ""
        );
    const filtriDaApplicare =
        Object.keys(FILTRI_INIZIALI).some(

            nome =>
                filtri[nome] !== filtriApplicati[nome]
        );


    /* Annullamento di una prenotazione */
    async function gestisciAnnullamento(prenotazione) {

        if (
            annullamentoInCorso.current ||
            inCaricamento
        ) {

            return;
        }
        setErroreOperazione("");
        setSuccesso("");
        if (!puoAnnullare(prenotazione)) {

            setErroreOperazione(

                "La prenotazione non può più essere annullata."
            );
            setTentativo(
                precedente => precedente + 1
            );
            return;
        }


        /* Richiesta di conferma */
        const confermato = window.confirm(

            `Confermi l'annullamento della prenotazione ` +
            `#${prenotazione.id_prenotazione}?\n\n` +
            `Paziente: ${nomePaziente(prenotazione)}\n` +
            `Esame: ${prenotazione.nome_esame || prenotazione.id_esame}\n` +
            `Data: ${formattaData(prenotazione.data_appuntamento)}\n` +
            `Orario: ${formattaOra(prenotazione.ora_inizio)}\n\n` +
            "Questa operazione non può essere annullata."
        );
        if (!confermato) {
            return;
        }


        /* Nuova verifica dopo la conferma */
        if (!puoAnnullare(prenotazione)) {

            setErroreOperazione(
                "L'appuntamento è già iniziato."
            );
            setTentativo(
                precedente => precedente + 1
            );
            return;
        }
        annullamentoInCorso.current = true;
        setAnnullamentoAttivo(
            prenotazione.id_prenotazione
        );
        try {

            await annullaPrenotazione(

                token,
                prenotazione.id_prenotazione
            );
            setSuccesso(

                `Prenotazione #${prenotazione.id_prenotazione} ` +
                "annullata correttamente."
            );
        } catch (errore) {

            if (errore.stato === 401) {

                logout();
                return;
            }
            if (
                errore.stato == null ||
                errore.stato >= 500
            ) {

                setErroreOperazione(

                    "Non è stato possibile procedere " +
                    "con l'annullamento. " +
                    "Verifica lo stato aggiornato " +
                    "prima di riprovare."
                );
            } else {

                setErroreOperazione(errore.message);
            }
        } finally {

            annullamentoInCorso.current = false;
            setAnnullamentoAttivo(null);
            setInCaricamento(true);
            setTentativo(
                precedente => precedente + 1
            );
        }
    }


    /* Interfaccia della pagina */
    return (

        <div className="dashboard">
            <div className="appuntamenti-intestazione">
                <div className="dashboard-titolo">
                    <h1>Gestione prenotazioni</h1>
                    <p>
                        Consulta e gestisci gli
                        appuntamenti del centro.
                    </p>
                </div>
                <div className="segreteria-prenotazioni-azioni">
                    <Pulsante
                        variante="outline"
                        disabilitato={
                            occupato ||
                            inCaricamento ||
                            caricamentoCataloghi
                        }
                        onClick={aggiornaDati}
                    >
                        <RotateCcw size={18} />
                        Aggiorna
                    </Pulsante>
                    <Link
                        to="/segreteria/nuova-prenotazione"
                        className="btn btn-primary"
                    >
                        <CalendarPlus size={18} />
                        Nuova prenotazione
                    </Link>
                </div>
            </div>


            {/* Messaggi delle operazioni */}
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
            {avvisoCataloghi && (

                <Messaggio tipo="warning">
                    {avvisoCataloghi}
                </Messaggio>
            )}

            {/* Ricerca e filtri */}
            <form
                className="card segreteria-prenotazioni-filtri"
                onSubmit={applicaFiltri}
            >
                <div className="dashboard-sezione-titolo">
                    <h2>Ricerca e filtri</h2>
                    <Search size={24} />
                </div>
                <fieldset
                    className="segreteria-filtri-fieldset"
                    disabled={
                        inCaricamento || occupato
                    }
                >
                    <div className="segreteria-filtri-griglia">
                        <div className="form-group">
                            <label
                                className="form-label"
                                htmlFor="segreteria-ricerca"
                            >
                                Cerca paziente o ID
                            </label>
                            <div className="campo-ricerca">
                                <Search size={20} />
                                <input
                                    id="segreteria-ricerca"
                                    type="search"
                                    className="form-control"
                                    placeholder="Nome, cognome o ID..."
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
                                className="form-label"
                                htmlFor="segreteria-data"
                            >
                                Data appuntamento
                            </label>
                            <input
                                id="segreteria-data"
                                name="data_appuntamento"
                                type="date"
                                className="form-control"
                                value={filtri.data_appuntamento}
                                onChange={modificaFiltro}
                            />
                        </div>
                        <div className="form-group">
                            <label
                                className="form-label"
                                htmlFor="segreteria-paziente"
                            >
                                Paziente
                            </label>
                            <select
                                id="segreteria-paziente"
                                name="id_paziente"
                                className="form-control"
                                value={filtri.id_paziente}
                                disabled={
                                    caricamentoCataloghi ||
                                    !cataloghiDisponibili.pazienti
                                }
                                onChange={modificaFiltro}
                            >
                                <option value="">
                                    Tutti i pazienti
                                </option>
                                {pazienti.map(paziente => (

                                    <option
                                        key={paziente.id_paziente}
                                        value={paziente.id_paziente}
                                    >
                                        {paziente.cognome}
                                        {" "}
                                        {paziente.nome}
                                        {" — #"}
                                        {paziente.id_paziente}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label
                                className="form-label"
                                htmlFor="segreteria-medico"
                            >
                                Medico
                            </label>
                            <select
                                id="segreteria-medico"
                                name="id_medico"
                                className="form-control"
                                value={filtri.id_medico}
                                disabled={
                                    caricamentoCataloghi ||
                                    !cataloghiDisponibili.medici
                                }
                                onChange={modificaFiltro}
                            >
                                <option value="">
                                    Tutti i medici
                                </option>
                                {medici.map(medico => (

                                    <option
                                        key={medico.id_medico}
                                        value={medico.id_medico}
                                    >
                                        {medico.cognome}
                                        {" "}
                                        {medico.nome}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label
                                className="form-label"
                                htmlFor="segreteria-esame"
                            >
                                Esame
                            </label>
                            <select
                                id="segreteria-esame"
                                name="id_esame"
                                className="form-control"
                                value={filtri.id_esame}
                                disabled={
                                    caricamentoCataloghi ||
                                    !cataloghiDisponibili.esami
                                }
                                onChange={modificaFiltro}
                            >
                                <option value="">
                                    Tutti gli esami
                                </option>
                                {esami.map(esame => (

                                    <option
                                        key={esame.id_esame}
                                        value={esame.id_esame}
                                    >
                                        {esame.nome}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label
                                className="form-label"
                                htmlFor="segreteria-stato"
                            >
                                Stato
                            </label>
                            <select
                                id="segreteria-stato"
                                name="stato"
                                className="form-control"
                                value={filtri.stato}
                                onChange={modificaFiltro}
                            >
                                <option value="">
                                    Tutti gli stati
                                </option>
                                <option value="CONFERMATA">
                                    Confermata
                                </option>
                                <option value="COMPLETATA">
                                    Completata
                                </option>
                                <option value="ANNULLATA">
                                    Annullata
                                </option>
                            </select>
                        </div>
                    </div>
                    <div className="appuntamenti-filtri-azioni">
                        <Pulsante tipo="submit">
                            <Search size={18} />
                            Applica filtri
                        </Pulsante>
                        <Pulsante
                            variante="outline"
                            onClick={mostraOggi}
                        >
                            <CalendarDays size={18} />
                            Oggi
                        </Pulsante>
                        <Pulsante
                            variante="outline"
                            onClick={azzeraFiltri}
                        >
                            <RotateCcw size={18} />
                            Azzera filtri
                        </Pulsante>
                    </div>
                </fieldset>
                {filtriDaApplicare && (

                    <p className="text-muted">
                        Premi Applica filtri per aggiornare
                        i risultati secondo i criteri selezionati.
                    </p>
                )}
            </form>


            {/* Caricamento delle prenotazioni */}
            {inCaricamento ? (

                <Caricamento
                    messaggio="Caricamento delle prenotazioni..."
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
                    {/* Statistiche */}
                    <p className="appuntamenti-risultati">
                        {filtriAttivi
                            ? "Riepilogo delle prenotazioni filtrate"
                            : "Riepilogo generale delle prenotazioni"}
                    </p>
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
                                        <Icona size={26} />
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

                    {/* Risultati */}
                    <p
                        className="appuntamenti-risultati"
                        aria-live="polite"
                    >
                        {prenotazioniFiltrate.length}
                        {" "}
                        {prenotazioniFiltrate.length === 1
                            ? "prenotazione trovata"
                            : "prenotazioni trovate"}
                    </p>

                    {/* Elenco delle prenotazioni */}
                    {prenotazioniFiltrate.length === 0 ? (

                        <section className="card dashboard-appuntamento-vuoto">
                            <CalendarDays size={48} />
                            <h3>
                                Nessuna prenotazione trovata
                            </h3>
                            <p>
                                {filtriAttivi
                                    ? "Nessuna prenotazione corrisponde ai filtri applicati."
                                    : "Non risultano prenotazioni registrate."}
                            </p>
                            {filtriAttivi && (

                                <Pulsante
                                    variante="outline"
                                    onClick={azzeraFiltri}
                                >
                                    Mostra tutte le prenotazioni
                                </Pulsante>
                            )}
                        </section>
                    ) : (

                        <section className="card appuntamenti-tabella segreteria-prenotazioni-tabella">
                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">ID</th>
                                            <th scope="col">Paziente</th>
                                            <th scope="col">Esame</th>
                                            <th scope="col">Medico</th>
                                            <th scope="col">Data</th>
                                            <th scope="col">Orario</th>
                                            <th scope="col">Stato</th>
                                            <th scope="col">Azioni</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {prenotazioniFiltrate.map(
                                            prenotazione => (

                                                <tr
                                                    key={
                                                        prenotazione.id_prenotazione
                                                    }
                                                >
                                                    <td className="appuntamento-id">
                                                        #{prenotazione.id_prenotazione}
                                                    </td>
                                                    <td className="appuntamento-paziente">
                                                        {
                                                            nomePaziente(
                                                                prenotazione
                                                            )
                                                        }
                                                    </td>
                                                    <td>
                                                        {
                                                            prenotazione.nome_esame ||

                                                            `Esame n. ${prenotazione.id_esame}`
                                                        }
                                                    </td>
                                                    <td>
                                                        {
                                                            nomeMedico(
                                                                prenotazione
                                                            )
                                                        }
                                                    </td>
                                                    <td className="appuntamento-data">
                                                        {
                                                            formattaData(
                                                                prenotazione.data_appuntamento
                                                            )
                                                        }
                                                    </td>
                                                    <td>
                                                        <span className="appuntamento-orario">
                                                            <Clock size={16} />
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
                                                    </td>
                                                    <td>
                                                        <StatoPrenotazione
                                                            stato={
                                                                prenotazione.stato
                                                            }
                                                        />
                                                    </td>
                                                    <td>
                                                        {puoAnnullare(
                                                            prenotazione
                                                        ) ? (

                                                            <Pulsante
                                                                variante="outline"
                                                                className="segreteria-annulla-btn"
                                                                disabilitato={occupato}
                                                                onClick={() =>
                                                                    gestisciAnnullamento(
                                                                        prenotazione
                                                                    )
                                                                }
                                                            >
                                                                {annullamentoAttivo ===
                                                                    prenotazione.id_prenotazione ? (
                                                                    <>
                                                                        <LoaderCircle
                                                                            size={17}
                                                                            className="caricamento-icona"
                                                                        />
                                                                        Annullamento...
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <CalendarX size={17} />
                                                                        Annulla
                                                                    </>
                                                                )}
                                                            </Pulsante>
                                                        ) : (

                                                            <span className="text-muted">
                                                                —
                                                            </span>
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
                </>
            )}


            {/* Informazioni operative */}
            <section className="appuntamenti-nota">
                <ShieldCheck size={24} />
                <div>
                    <h3>
                        Regole di annullamento
                    </h3>
                    <p>
                        Il personale della segreteria
                        può annullare una prenotazione
                        confermata fino all'inizio
                        dell'appuntamento, anche quando
                        mancano meno di 48 ore.

                        Le prestazioni completate e
                        gli appuntamenti già iniziati
                        non possono essere annullati.
                    </p>
                </div>
            </section>
        </div>
    );
}

export default Prenotazioni;
