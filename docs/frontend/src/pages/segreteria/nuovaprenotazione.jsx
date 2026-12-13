import {
    useState,
    useEffect,
    useRef,
} from "react";

import {
    Link,
    useSearchParams,
} from "react-router-dom";

import {
    Users,
    UserRound,
    Search,
    Stethoscope,
    CalendarDays,
    CalendarCheck,
    CalendarPlus,
    Clock,
    ShieldCheck,
    CircleCheck,
    ArrowRight,
    RotateCcw,
    LoaderCircle,
    Info,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import {
    recuperaPazienti,
} from "../../services/utenti";

import {
    recuperaEsami,
} from "../../services/esami";

import {
    recuperaDisponibilita,
    creaPrenotazione,
} from "../../services/prenotazioni";

import {
    formattaData,
    formattaOra,
    formattaPrezzo,
    dataOdierna,
    dataOraAppuntamento,
} from "../../utils/formattazione";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";
import StatoPrenotazione from "../../components/statoprenotazione";


/* Pagina di prenotazione */
function NuovaPrenotazione() {

    const { token, logout } = useAutenticazione();
    const [parametri] = useSearchParams();
    const [pazienti, setPazienti] = useState([]);
    const [esami, setEsami] = useState([]);
    const [inCaricamento, setInCaricamento] =
        useState(true);
    const [errore, setErrore] = useState("");
    const [tentativo, setTentativo] = useState(0);
    const [ricercaPaziente, setRicercaPaziente] =
        useState("");
    const [idPaziente, setIdPaziente] =
        useState(parametri.get("id_paziente") || "");
    const [idEsame, setIdEsame] =
        useState(parametri.get("id_esame") || "");
    const [dataAppuntamento, setDataAppuntamento] =
        useState(dataOdierna);
    const [orarioSelezionato, setOrarioSelezionato] =
        useState(null);
    const [disponibilita, setDisponibilita] =
        useState([]);
    const [ricercaEffettuata, setRicercaEffettuata] =
        useState(false);
    const [erroreDisponibilita, setErroreDisponibilita] =
        useState("");
    const [operazione, setOperazione] = useState("");
    const [errorePrenotazione, setErrorePrenotazione] =
        useState("");
    const [esitoIncerto, setEsitoIncerto] =
        useState(false);
    const [prenotazioneCreata, setPrenotazioneCreata] =
        useState(null);
    const bloccoOperazione = useRef(false);
    const controllerDisponibilita = useRef(null);
    const occupato = operazione !== "";
    const moduloDisabilitato =
        occupato || esitoIncerto;


    /* Recupero dei cataloghi */
    useEffect(() => {

        const controller = new AbortController();
        async function caricaDati() {

            setInCaricamento(true);
            setErrore("");
            try {

                const [elencoPazienti, elencoEsami] =
                    await Promise.all([

                        recuperaPazienti(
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
                const pazientiAttivi = elencoPazienti
                    .filter(paziente => paziente.attivo)
                    .sort((a, b) =>
                        a.cognome.localeCompare(
                            b.cognome,
                            "it"
                        ) ||
                        a.nome.localeCompare(
                            b.nome,
                            "it"
                        )
                    );
                const esamiAttivi = elencoEsami
                    .filter(esame => esame.attivo)
                    .sort((a, b) =>
                        a.nome.localeCompare(
                            b.nome,
                            "it"
                        )
                    );
                setPazienti(pazientiAttivi);
                setEsami(esamiAttivi);
                setIdPaziente(precedente =>
                    pazientiAttivi.some(paziente =>
                        String(paziente.id_paziente) ===
                            precedente
                    )
                        ? precedente
                        : ""
                );
                setIdEsame(precedente =>
                    esamiAttivi.some(esame =>
                        String(esame.id_esame) ===
                            precedente
                    )
                        ? precedente
                        : ""
                );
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


    /* Interruzione della ricerca all'uscita dalla pagina */
    useEffect(() => {

        return () => {

            controllerDisponibilita.current?.abort();
        };
    }, []);


    /* Ricerca dei pazienti */
    const testoRicerca =
        ricercaPaziente.trim().toLowerCase();
    const pazientiFiltrati = pazienti.filter(paziente => {

        const nominativo =
            `${paziente.nome} ${paziente.cognome}`
                .toLowerCase();
        const nominativoInverso =
            `${paziente.cognome} ${paziente.nome}`
                .toLowerCase();
        const codiceFiscale =
            (paziente.codice_fiscale || "")
                .toLowerCase();
        return (

            nominativo.includes(testoRicerca) ||
            nominativoInverso.includes(testoRicerca) ||
            codiceFiscale.includes(testoRicerca)
        );
    });


    /* Individuazione degli elementi selezionati */
    const pazienteSelezionato = pazienti.find(

        paziente =>
            String(paziente.id_paziente) === idPaziente
    ) || null;
    const esameSelezionato = esami.find(

        esame =>
            String(esame.id_esame) === idEsame
    ) || null;


    /* Mantiene visibile il paziente già selezionato */
    const opzioniPazienti =
        pazienteSelezionato &&
        !pazientiFiltrati.some(paziente =>
            String(paziente.id_paziente) === idPaziente
        )
            ? [
                pazienteSelezionato,
                ...pazientiFiltrati,
            ]
            : pazientiFiltrati;

    /* Azzeramento delle disponibilità */
    function azzeraDisponibilita() {

        setDisponibilita([]);
        setOrarioSelezionato(null);
        setRicercaEffettuata(false);
        setErroreDisponibilita("");
        setErrorePrenotazione("");
    }


    /* Modifica del paziente */
    function modificaPaziente(evento) {

        setIdPaziente(evento.target.value);
        azzeraDisponibilita();
    }


    /* Modifica dell'esame */
    function modificaEsame(evento) {

        setIdEsame(evento.target.value);
        azzeraDisponibilita();
    }


    /* Modifica della data */
    function modificaData(evento) {

        setDataAppuntamento(evento.target.value);
        azzeraDisponibilita();
    }


    /* Verifica dei dati necessari alla ricerca */
    const puoCercare =
        pazienteSelezionato !== null &&
        esameSelezionato !== null &&
        dataAppuntamento !== "" &&
        dataAppuntamento >= dataOdierna();


    /* Ricerca degli orari disponibili */
    async function cercaDisponibilita() {

        if (
            bloccoOperazione.current ||
            esitoIncerto
        ) {
            return;
        }
        azzeraDisponibilita();
        if (!puoCercare) {

            setErroreDisponibilita(

                "Seleziona un paziente, un esame " +
                "e una data valida."
            );
            return;
        }
        bloccoOperazione.current = true;
        setOperazione("disponibilita");
        const controller = new AbortController();
        controllerDisponibilita.current = controller;
        try {

            const risultato =
                await recuperaDisponibilita(

                    token,
                    Number(idEsame),
                    dataAppuntamento,
                    Number(idPaziente),
                    controller.signal
                );
            if (controller.signal.aborted) {
                return;
            }
            const orari = risultato.orari_disponibili;
            if (!Array.isArray(orari)) {

                throw new Error(

                    "Il formato delle disponibilità " +
                    "restituite dal server non è valido."
                );
            }
            setDisponibilita(orari);
            setRicercaEffettuata(true);
        } catch (errore) {

            if (controller.signal.aborted) {
                return;
            }
            if (errore.stato === 401) {

                logout();
                return;
            }
            setErroreDisponibilita(errore.message);
        } finally {

            bloccoOperazione.current = false;
            if (!controller.signal.aborted) {
                setOperazione("");
            }
        }
    }


    /* Verifica dell'orario selezionato */
    const inizioSelezionato = orarioSelezionato
        ? dataOraAppuntamento(

            dataAppuntamento,
            orarioSelezionato.ora_inizio
        )
        : null;
    const puoConfermare =
        puoCercare &&
        ricercaEffettuata &&
        orarioSelezionato !== null &&
        inizioSelezionato !== null &&
        inizioSelezionato > new Date() &&
        !moduloDisabilitato;


    /* Creazione della prenotazione */
    async function confermaPrenotazione() {

        if (
            bloccoOperazione.current ||
            esitoIncerto
        ) {
            return;
        }
        setErrorePrenotazione("");
        const inizio = orarioSelezionato
            ? dataOraAppuntamento(

                dataAppuntamento,
                orarioSelezionato.ora_inizio
            )
            : null;
        if (
            !puoConfermare ||
            !inizio ||
            inizio <= new Date()
        ) {

            setErrorePrenotazione(

                "I dati della prenotazione non sono " +
                "più validi. Verifica le disponibilità."
            );
            return;
        }

        /* Controllo finale dei dati */
        const confermato = window.confirm(

            "Confermi la prenotazione?\n\n" +
            `Paziente: ${pazienteSelezionato.nome} ` +
            `${pazienteSelezionato.cognome}\n` +
            `Esame: ${esameSelezionato.nome}\n` +
            `Data: ${formattaData(dataAppuntamento)}\n` +
            `Ora: ${formattaOra(orarioSelezionato.ora_inizio)}`
        );
        if (!confermato) {
            return;
        }
        if (inizio <= new Date()) {

            azzeraDisponibilita();
            setErrorePrenotazione(

                "L'orario selezionato non è più valido. " +
                "Ripeti la ricerca delle disponibilità."
            );
            return;
        }
        bloccoOperazione.current = true;
        setOperazione("prenotazione");
        try {

            const dati = {

                id_paziente: Number(idPaziente),
                id_esame: Number(idEsame),
                data_appuntamento: dataAppuntamento,
                ora_inizio:
                    orarioSelezionato.ora_inizio,
            };
            const risultato =
                await creaPrenotazione(token, dati);
            setPrenotazioneCreata({

                ...risultato,
                nomePaziente:
                    `${pazienteSelezionato.nome} ` +
                    pazienteSelezionato.cognome,
                nomeEsame: esameSelezionato.nome,
                prezzo: esameSelezionato.prezzo,
            });
        } catch (errore) {

            if (errore.stato === 401) {

                logout();
                return;
            }
            if (
                errore.stato === 400 ||
                errore.stato === 409
            ) {

                azzeraDisponibilita();
                setErrorePrenotazione(

                    errore.message +
                    " Verifica nuovamente le disponibilità."
                );
            } else if (

                errore.stato == null ||
                errore.stato >= 500
            ) {

                setEsitoIncerto(true);
                setErrorePrenotazione(

                    "Non è stato possibile confermare " +
                    "l'esito della prenotazione. " +
                    "Consulta l'elenco delle prenotazioni " +
                    "prima di effettuare un nuovo tentativo."
                );
            } else {

                setErrorePrenotazione(errore.message);
            }
        } finally {

            bloccoOperazione.current = false;
            setOperazione("");
        }
    }


    /* Ripristino del modulo */
    function nuovaPrenotazione() {

        setPrenotazioneCreata(null);
        setIdPaziente("");
        setIdEsame("");
        setRicercaPaziente("");
        setDataAppuntamento(dataOdierna());
        setEsitoIncerto(false);
        azzeraDisponibilita();
        setTentativo(
            precedente => precedente + 1
        );
    }


    /* Schermata di conferma finale */
    if (prenotazioneCreata) {

        return (

            <div className="dashboard">
                <div className="dashboard-titolo">
                    <h1>Prenotazione confermata</h1>
                    <p>
                        La prestazione è stata
                        registrata correttamente.
                    </p>
                </div>
                <section className="card prenotazione-successo">
                    <div className="prenotazione-successo-icona">
                        <CircleCheck size={52} />
                    </div>
                    <h2>Prenotazione completata con successo</h2>
                    <p>
                        Il medico è stato assegnato
                        automaticamente dal sistema.
                    </p>
                    <StatoPrenotazione
                        stato={prenotazioneCreata.stato}
                    />
                    <dl className="segreteria-conferma-dati">
                        <div>
                            <dt>Numero prenotazione</dt>
                            <dd>
                                #{prenotazioneCreata.id_prenotazione}
                            </dd>
                        </div>
                        <div>
                            <dt>Paziente</dt>
                            <dd>
                                {prenotazioneCreata.nomePaziente}
                            </dd>
                        </div>
                        <div>
                            <dt>Esame</dt>
                            <dd>
                                {prenotazioneCreata.nomeEsame}
                            </dd>
                        </div>
                        <div>
                            <dt>Data</dt>
                            <dd>
                                {formattaData(
                                    prenotazioneCreata.data_appuntamento
                                )}
                            </dd>
                        </div>
                        <div>
                            <dt>Orario</dt>
                            <dd>
                                {formattaOra(
                                    prenotazioneCreata.ora_inizio
                                )}
                                {" - "}
                                {formattaOra(
                                    prenotazioneCreata.ora_fine
                                )}
                            </dd>
                        </div>
                        <div>
                            <dt>Medico assegnato</dt>
                            <dd>
                                Medico n. {prenotazioneCreata.id_medico}
                            </dd>
                        </div>
                        <div>
                            <dt>Costo prestazione</dt>
                            <dd>
                                {formattaPrezzo(
                                    prenotazioneCreata.prezzo
                                )}
                            </dd>
                        </div>
                    </dl>
                    <Messaggio tipo="success">
                        La prenotazione è ora disponibile
                        anche nell'area riservata del paziente
                        e nell'agenda del medico assegnato.
                    </Messaggio>
                    <div className="prenotazione-successo-azioni">
                        <Link
                            to="/segreteria/prenotazioni"
                            className="btn btn-primary"
                        >
                            Consulta prenotazioni
                            <ArrowRight size={18} />
                        </Link>
                        <Pulsante
                            variante="outline"
                            onClick={nuovaPrenotazione}
                        >
                            <CalendarPlus size={18} />
                            Nuova prenotazione
                        </Pulsante>
                    </div>
                </section>
            </div>
        );
    }


    /* Interfaccia principale */
    return (

        <div className="dashboard">
            <div className="dashboard-titolo">
                <h1>Nuova prenotazione</h1>
                <p>
                    Prenota un esame per conto del paziente.
                </p>
            </div>
            {inCaricamento ? (

                <Caricamento
                    messaggio="Caricamento dei pazienti e degli esami..."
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

                <div className="prenotazione-layout">
                    <div className="prenotazione-modulo">
                        <section className="card">
                            <div className="prenotazione-titolo">
                                <span className="prenotazione-numero">
                                    1
                                </span>
                                <h2>Seleziona paziente</h2>
                            </div>
                            {pazienti.length === 0 && (

                                <Messaggio tipo="warning">
                                    Non sono disponibili
                                    pazienti con account attivo.
                                </Messaggio>
                            )}
                            <div className="form-group">
                                <label
                                    htmlFor="cerca-paziente"
                                    className="form-label"
                                >
                                    Cerca paziente
                                </label>
                                <div className="campo-ricerca">
                                    <Search size={20} />
                                    <input
                                        id="cerca-paziente"
                                        type="search"
                                        className="form-control"
                                        placeholder="Nome, cognome o codice fiscale..."
                                        value={ricercaPaziente}
                                        disabled={moduloDisabilitato}
                                        onChange={evento =>
                                            setRicercaPaziente(
                                                evento.target.value
                                            )
                                        }
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label
                                    htmlFor="seleziona-paziente"
                                    className="form-label"
                                >
                                    Paziente
                                </label>
                                <select
                                    id="seleziona-paziente"
                                    className="form-control"
                                    value={idPaziente}
                                    disabled={moduloDisabilitato}
                                    onChange={modificaPaziente}
                                >
                                    <option value="">
                                        Seleziona un paziente
                                    </option>
                                    {opzioniPazienti.map(paziente => (

                                        <option
                                            key={paziente.id_paziente}
                                            value={paziente.id_paziente}
                                        >
                                            {paziente.cognome}
                                            {" "}
                                            {paziente.nome}
                                            {" — "}
                                            {formattaData(
                                                paziente.data_nascita
                                            )}
                                            {" — #"}
                                            {paziente.id_paziente}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <p className="segreteria-pazienti-risultati">
                                {pazientiFiltrati.length}
                                {" "}
                                pazienti corrispondenti alla ricerca.
                            </p>
                            {pazienteSelezionato && (

                                <div className="segreteria-paziente-selezionato">
                                    <div className="segreteria-paziente-icona">
                                        <UserRound size={28} />
                                    </div>
                                    <div>
                                        <h3>
                                            {pazienteSelezionato.nome}
                                            {" "}
                                            {pazienteSelezionato.cognome}
                                        </h3>
                                        <p>
                                            Codice fiscale:{" "}
                                            {pazienteSelezionato.codice_fiscale}
                                        </p>
                                        <p>
                                            Data di nascita:{" "}
                                            {formattaData(
                                                pazienteSelezionato.data_nascita
                                            )}
                                        </p>
                                        <p>
                                            Paziente #{pazienteSelezionato.id_paziente}
                                        </p>
                                    </div>
                                    <CircleCheck
                                        size={24}
                                        className="text-success"
                                    />
                                </div>
                            )}
                            <Link
                                to="/segreteria/pazienti"
                                className="segreteria-link-anagrafica"
                            >
                                <Users size={17} />
                                Consulta anagrafica pazienti
                            </Link>
                        </section>


                        {/* Selezione dell'esame */}
                        <section className="card">
                            <div className="prenotazione-titolo">
                                <span className="prenotazione-numero">
                                    2
                                </span>
                                <h2>Seleziona esame</h2>
                            </div>
                            <div className="form-group">
                                <label
                                    htmlFor="segreteria-esame"
                                    className="form-label"
                                >
                                    Prestazione diagnostica
                                </label>
                                <select
                                    id="segreteria-esame"
                                    className="form-control"
                                    value={idEsame}
                                    disabled={moduloDisabilitato}
                                    onChange={modificaEsame}
                                >
                                    <option value="">
                                        Seleziona un esame
                                    </option>
                                    {esami.map(esame => (

                                        <option
                                            key={esame.id_esame}
                                            value={esame.id_esame}
                                        >
                                            {esame.nome}
                                            {" — "}
                                            {formattaPrezzo(esame.prezzo)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {esameSelezionato && (

                                <div className="prenotazione-esame">
                                    <Stethoscope size={28} />
                                    <div>
                                        <h3>
                                            {esameSelezionato.nome}
                                        </h3>
                                        <p>
                                            {esameSelezionato.descrizione}
                                        </p>
                                        <div className="prenotazione-esame-dati">
                                            <span>
                                                <Clock size={17} />
                                                {esameSelezionato.durata_minuti}
                                                {" minuti"}
                                            </span>
                                            <strong>
                                                {formattaPrezzo(
                                                    esameSelezionato.prezzo
                                                )}
                                            </strong>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </section>

                        {/* Selezione della data e dell'orario */}
                        <section className="card">
                            <div className="prenotazione-titolo">
                                <span className="prenotazione-numero">
                                    3
                                </span>
                                <h2>Data e orario</h2>
                            </div>
                            <div className="form-group">
                                <label
                                    htmlFor="segreteria-data"
                                    className="form-label"
                                >
                                    Data appuntamento
                                </label>
                                <input
                                    id="segreteria-data"
                                    type="date"
                                    className="form-control"
                                    min={dataOdierna()}
                                    value={dataAppuntamento}
                                    disabled={moduloDisabilitato}
                                    onChange={modificaData}
                                />
                            </div>
                            <Pulsante
                                intero
                                disabilitato={
                                    !puoCercare ||
                                    moduloDisabilitato
                                }
                                onClick={cercaDisponibilita}
                            >
                                {operazione === "disponibilita" ? (

                                    <>
                                        <LoaderCircle
                                            size={20}
                                            className="caricamento-icona"
                                        />
                                        Ricerca in corso...
                                    </>
                                ) : (
                                    <>
                                        <Search size={20} />
                                        Cerca disponibilità
                                    </>
                                )}
                            </Pulsante>
                            {erroreDisponibilita && (

                                <div className="prenotazione-errore">
                                    <Messaggio tipo="danger">
                                        {erroreDisponibilita}
                                    </Messaggio>
                                </div>
                            )}

                            {ricercaEffettuata && (

                                <div className="segreteria-disponibilita">
                                    <h3>Orari disponibili</h3>
                                    {disponibilita.length === 0 ? (

                                        <Messaggio tipo="info">
                                            Non risultano orari
                                            disponibili per il paziente,
                                            l'esame e la data selezionati.
                                            Prova a scegliere un'altra data.
                                        </Messaggio>
                                    ) : (
                                        <>
                                            <p className="text-muted">
                                                Seleziona un orario.
                                            </p>
                                            <div className="prenotazione-orari">
                                                {disponibilita.map(orario => (

                                                    <button
                                                        key={orario.ora_inizio}
                                                        type="button"
                                                        className={

                                                            "prenotazione-orario" +
                                                            (

                                                                orarioSelezionato?.ora_inizio ===
                                                                    orario.ora_inizio
                                                                    ? " selezionato"
                                                                    : ""
                                                            )
                                                        }
                                                        disabled={moduloDisabilitato}
                                                        aria-pressed={
                                                            orarioSelezionato?.ora_inizio ===
                                                                orario.ora_inizio
                                                        }
                                                        onClick={() => {

                                                            setOrarioSelezionato(
                                                                orario
                                                            );
                                                            setErrorePrenotazione("");
                                                        }}
                                                    >
                                                        {formattaOra(
                                                            orario.ora_inizio
                                                        )}
                                                    </button>
                                                ))}
                                            </div>
                                            <p className="text-muted">
                                                {disponibilita.length}
                                                {" "}
                                                orari disponibili.
                                            </p>
                                        </>
                                    )}
                                </div>
                            )}
                        </section>
                    </div>


                    {/* Riepilogo laterale */}
                    <aside className="prenotazione-laterale">
                        <section className="card">
                            <div className="dashboard-sezione-titolo">
                                <h2>Riepilogo prenotazione</h2>
                                <CalendarCheck size={24} />
                            </div>
                            <div className="prenotazione-riepilogo">
                                <div>
                                    <span>Paziente</span>
                                    <strong>
                                        {pazienteSelezionato
                                            ? `${pazienteSelezionato.nome} ${pazienteSelezionato.cognome}`
                                            : "Da selezionare"}
                                    </strong>
                                </div>
                                <div>
                                    <span>Esame</span>
                                    <strong>
                                        {esameSelezionato?.nome ||
                                            "Da selezionare"}
                                    </strong>
                                </div>
                                <div>
                                    <span>Data</span>
                                    <strong>
                                        {dataAppuntamento
                                            ? formattaData(dataAppuntamento)
                                            : "Da selezionare"}
                                    </strong>
                                </div>
                                <div>
                                    <span>Orario</span>
                                    <strong>
                                        {orarioSelezionato
                                            ? (
                                                formattaOra(
                                                    orarioSelezionato.ora_inizio
                                                ) +
                                                " - " +
                                                formattaOra(
                                                    orarioSelezionato.ora_fine
                                                )
                                            )
                                            : "Da selezionare"}
                                    </strong>
                                </div>
                                <div>
                                    <span>Durata</span>
                                    <strong>
                                        {esameSelezionato

                                            ? `${esameSelezionato.durata_minuti} minuti`
                                            : "—"}
                                    </strong>
                                </div>
                                <div>
                                    <span>Medico</span>
                                    <strong>
                                        Assegnazione automatica
                                    </strong>
                                </div>
                            </div>
                            <div className="prenotazione-totale">
                                <span>Costo prestazione</span>
                                <strong>
                                    {esameSelezionato
                                        ? formattaPrezzo(
                                            esameSelezionato.prezzo
                                        )
                                        : "—"}
                                </strong>
                            </div>
                            <div className="prenotazione-nota">
                                <Info size={20} />
                                <p>
                                    Il medico verrà assegnato
                                    automaticamente in base
                                    alle competenze e alle
                                    disponibilità.
                                </p>
                            </div>
                            {errorePrenotazione && (

                                <div className="prenotazione-errore">
                                    <Messaggio tipo="danger">
                                        {errorePrenotazione}
                                    </Messaggio>
                                </div>
                            )}
                            {esitoIncerto ? (

                                <Link
                                    to="/segreteria/prenotazioni"
                                    className="btn btn-outline btn-block"
                                >
                                    Verifica le prenotazioni
                                    <ArrowRight size={18} />
                                </Link>
                            ) : (

                                <Pulsante
                                    intero
                                    disabilitato={!puoConfermare}
                                    onClick={confermaPrenotazione}
                                >
                                    {operazione === "prenotazione" ? (
                                        <>
                                            <LoaderCircle
                                                size={20}
                                                className="caricamento-icona"
                                            />
                                            Prenotazione in corso...
                                        </>
                                    ) : (
                                        <>
                                            <CalendarCheck size={20} />
                                            Conferma prenotazione
                                        </>
                                    )}
                                </Pulsante>
                            )}
                        </section>
                        <section className="prenotazione-sicurezza">
                            <ShieldCheck size={26} />
                            <div>
                                <h3>Controllo delle disponibilità</h3>
                                <p>
                                    Prima di confermare,
                                    il sistema verifica nuovamente
                                    gli orari dei medici e gli
                                    appuntamenti del paziente.
                                </p>
                            </div>
                        </section>
                    </aside>
                </div>
            )}
        </div>
    );
}

export default NuovaPrenotazione;