import {
    useState,
    useEffect,
} from "react";

import {
    Link,
    useSearchParams,
} from "react-router-dom";

import {
    CalendarDays,
    CalendarCheck,
    CalendarPlus,
    ClipboardPlus,
    Clock,
    Search,
    ShieldCheck,
    CircleCheck,
    Info,
    ArrowRight,
    RotateCcw,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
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
} from "../../utils/formattazione";

import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";
import StatoPrenotazione from "../../components/statoprenotazione";


function NuovaPrenotazione() {

    const {
        token,
        logout,
    } = useAutenticazione();


    /* Lettura dell'identificativo dall'URL */
    const [parametri] = useSearchParams();

    /* Stato del catalogo */
    const [esami, setEsami] = useState([]);
    const [
        caricamentoEsami,
        setCaricamentoEsami,
    ] = useState(true);
    const [erroreEsami, setErroreEsami] =
        useState("");
    const [tentativo, setTentativo] =
        useState(0);


    /* Dati della prenotazione */
    const [idEsame, setIdEsame] = useState(
        () => parametri.get("id_esame") || ""
    );
    const [data, setData] =
        useState(dataOdierna);
    const [orari, setOrari] =
        useState([]);
    const [orario, setOrario] =
        useState(null);


    /* Stato della disponibilità */
    const [
        caricamentoDisponibilita,
        setCaricamentoDisponibilita,
    ] = useState(false);
    const [
        disponibilitaVerificata,
        setDisponibilitaVerificata,
    ] = useState(false);


    /* Stato dell'invio */
    const [invio, setInvio] =
        useState(false);
    const [errore, setErrore] =
        useState("");
    const [prenotazione, setPrenotazione] =
        useState(null);


    /* Recupero degli esami */
    useEffect(() => {

        const controller = new AbortController();
        async function caricaEsami() {

            setCaricamentoEsami(true);
            setErroreEsami("");

            try {

                const dati = await recuperaEsami(
                    controller.signal
                );

                if (!controller.signal.aborted) {

                    const esamiAttivi = dati.filter(
                        esame => esame.attivo
                    );

                    setEsami(esamiAttivi);
                    setIdEsame(precedente =>
                        esamiAttivi.some(
                            esame =>
                                String(esame.id_esame) === precedente
                        )

                            ? precedente
                            : ""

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

                setErroreEsami(errore.message);
            } finally {

                if (!controller.signal.aborted) {
                    setCaricamentoEsami(false);
                }

            }
        }

        caricaEsami();
        return () => controller.abort();

    }, [logout, tentativo]);


    /* Individuazione dell'esame selezionato */
    const esameSelezionato = esami.find(

        esame =>
            String(esame.id_esame) === idEsame

    );


    /* Azzeramento delle disponibilità */
    function azzeraDisponibilita() {

        setOrari([]);
        setOrario(null);
        setDisponibilitaVerificata(false);
        setErrore("");

    }


    /* Modifica dell'esame */
    function cambiaEsame(evento) {

        setIdEsame(evento.target.value);
        azzeraDisponibilita();

    }


    /* Modifica della data */
    function cambiaData(evento) {

        setData(evento.target.value);
        azzeraDisponibilita();

    }


    /* Ricerca degli orari disponibili */
    async function cercaDisponibilita() {

        if (
            caricamentoDisponibilita ||
            invio
        ) {
            return;
        }
        azzeraDisponibilita();
        if (!esameSelezionato) {

            setErrore("Selezionare un esame.");
            return;
        }


        if (!data || data < dataOdierna()) {

            setErrore(
                "Selezionare una data valida."
            );
            return;
        }


        setCaricamentoDisponibilita(true);
        try {

            const risposta =
                await recuperaDisponibilita(

                    token,
                    esameSelezionato.id_esame,
                    data

                );

            setOrari(
                risposta.orari_disponibili
            );
            setDisponibilitaVerificata(true);
        } catch (errore) {

            if (errore.stato === 401) {

                logout();
                return;

            }

            setErrore(errore.message);

        } finally {

            setCaricamentoDisponibilita(false);

        }
    }


    /* Conferma della prenotazione */
    async function confermaPrenotazione() {

        if (
            invio ||
            caricamentoDisponibilita ||
            !esameSelezionato ||
            !data ||
            !orario ||
            !disponibilitaVerificata
        ) {
            return;
        }
        setErrore("");
        setInvio(true);
        try {

            const datiPrenotazione = {

                id_esame:
                    esameSelezionato.id_esame,
                data_appuntamento: data,
                ora_inizio: orario.ora_inizio,

            };
            const risposta =
                await creaPrenotazione(

                    token,
                    datiPrenotazione

                );
            setPrenotazione(risposta);
        } catch (errore) {

            if (errore.stato === 401) {

                logout();
                return;

            }


            if (
                errore.stato === 409 ||
                errore.stato === 400
            ) {

                azzeraDisponibilita();

                setErrore(

                    errore.message +
                    " Verificare nuovamente " +
                    "gli orari disponibili."

                );

            } else {

                setErrore(

                    errore.stato === null ||
                    errore.stato >= 500
                        ? "Non è stato possibile verificare " +
                          "l'esito della prenotazione. " +
                          "Controllare Le mie prenotazioni " +
                          "prima di riprovare."
                        : errore.message

                );

            }

        } finally {

            setInvio(false);

        }
    }


    /* Ripristino del modulo */
    function nuovaPrenotazione() {

        setPrenotazione(null);
        setIdEsame("");
        setData(dataOdierna());
        azzeraDisponibilita();

    }


    /* Blocco temporaneo dei campi */
    const campiDisabilitati =
        caricamentoDisponibilita || invio;


    /* Caricamento iniziale */
    if (caricamentoEsami) {

        return (

            <Caricamento
                messaggio="Caricamento degli esami..."
            />

        );
    }


    /* Errore nel caricamento del catalogo */
    if (erroreEsami) {

        return (

            <div className="dashboard">
                <h1>Nuova prenotazione</h1>
                <Messaggio tipo="danger">
                    {erroreEsami}
                </Messaggio>
                <div>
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
            </div>
        );
    }


    /* Prenotazione completata */
    if (prenotazione) {

        return (

            <div className="dashboard">
                <div className="dashboard-titolo">
                    <h1>Nuova prenotazione</h1>
                </div>
                <section className="card prenotazione-successo">
                    <div className="prenotazione-successo-icona">
                        <CircleCheck size={56} />
                    </div>
                    <h2>Prenotazione effettuata!</h2>
                    <p>
                        Il tuo appuntamento è stato
                        registrato correttamente.
                    </p>

                    <div className="prenotazione-riepilogo">
                        <div>
                            <span>Numero prenotazione</span>
                            <strong>
                                #{prenotazione.id_prenotazione}
                            </strong>
                        </div>
                        <div>
                            <span>Esame</span>
                            <strong>
                                {esameSelezionato?.nome}
                            </strong>
                        </div>
                        <div>
                            <span>Data</span>
                            <strong>
                                {
                                    formattaData(
                                        prenotazione.data_appuntamento
                                    )
                                }
                            </strong>
                        </div>
                        <div>
                            <span>Orario</span>
                            <strong>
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
                            </strong>
                        </div>
                        <div>
                            <span>Medico</span>
                            <strong>
                                Assegnato automaticamente
                            </strong>
                        </div>
                        <div>
                            <span>Stato</span>
                            <StatoPrenotazione
                                stato={prenotazione.stato}
                            />
                        </div>
                    </div>
                    <Messaggio tipo="success">
                        La prenotazione è stata salvata
                        nel sistema.
                    </Messaggio>
                    <div className="prenotazione-successo-azioni">
                        <Link
                            to="/paziente/prenotazioni"
                            className="btn btn-primary"
                        >
                            Le mie prenotazioni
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


    /* Modulo di prenotazione */
    return (

        <div className="dashboard">
            <div className="dashboard-titolo">
                <h1>Nuova prenotazione</h1>
                <p>
                    Seleziona un esame e verifica
                    gli appuntamenti disponibili.
                </p>
            </div>
            <div className="prenotazione-layout">
                <div className="prenotazione-modulo">


                    {/* Selezione dell'esame */}
                    <section className="card">
                        <div className="prenotazione-titolo">
                            <span className="prenotazione-numero">
                                1
                            </span>
                            <h2>Seleziona l'esame</h2>
                        </div>
                        <div className="form-group">
                            <label
                                htmlFor="esame"
                                className="form-label"
                            >
                                Esame diagnostico
                            </label>
                            <select
                                id="esame"
                                className="form-control"
                                value={idEsame}
                                onChange={cambiaEsame}
                                disabled={campiDisabilitati}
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
                                    </option>
                                ))}
                            </select>
                        </div>
                        {esami.length === 0 && (
                            <Messaggio tipo="info">
                                Nessun esame disponibile.
                            </Messaggio>
                        )}
                        {esameSelezionato && (
                            <div className="prenotazione-esame">
                                <ClipboardPlus size={28} />
                                <div>
                                    <h3>
                                        {esameSelezionato.nome}
                                    </h3>
                                    <p>
                                        {esameSelezionato.descrizione}
                                    </p>
                                    <div className="prenotazione-esame-dati">
                                        <span>
                                            <Clock size={18} />
                                            {esameSelezionato.durata_minuti}
                                            {" "}minuti
                                        </span>
                                        <strong>
                                            {
                                                formattaPrezzo(
                                                    esameSelezionato.prezzo
                                                )
                                            }
                                        </strong>
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>


                    {/* Selezione della data */}
                    <section className="card">
                        <div className="prenotazione-titolo">
                            <span className="prenotazione-numero">
                                2
                            </span>
                            <h2>Seleziona la data</h2>
                        </div>
                        <div className="form-group">
                            <label
                                htmlFor="data-appuntamento"
                                className="form-label"
                            >
                                Data dell'appuntamento
                            </label>
                            <input
                                id="data-appuntamento"
                                type="date"
                                className="form-control"
                                value={data}
                                min={dataOdierna()}
                                onChange={cambiaData}
                                disabled={campiDisabilitati}
                            />
                        </div>
                        <Pulsante
                            onClick={cercaDisponibilita}
                            disabilitato={
                                campiDisabilitati ||
                                !esameSelezionato ||
                                !data ||
                                data < dataOdierna()
                            }
                            intero
                        >
                            <Search size={20} />
                            {caricamentoDisponibilita
                                ? "Ricerca in corso..."
                                : "Cerca disponibilità"}
                        </Pulsante>
                    </section>


                    {/* Visualizzazione degli orari */}
                    <section className="card">
                        <div className="prenotazione-titolo">
                            <span className="prenotazione-numero">
                                3
                            </span>
                            <h2>Orari disponibili</h2>
                        </div>
                        {caricamentoDisponibilita ? (
                            <Caricamento
                                messaggio="Ricerca degli orari disponibili..."
                            />
                        ) : !disponibilitaVerificata ? (
                            <p className="text-muted">
                                Seleziona l'esame e la data
                                per verificare gli orari
                                disponibili.
                            </p>
                        ) : orari.length === 0 ? (
                            <Messaggio tipo="warning">
                                Nessun orario disponibile
                                per la data selezionata.
                                Prova a scegliere un'altra data.
                            </Messaggio>
                        ) : (
                            <>
                                <p className="prenotazione-orari-nota">
                                    {orari.length}
                                    {" "}
                                    {orari.length === 1
                                        ? "orario disponibile"
                                        : "orari disponibili"}
                                    {" per il "}
                                    {formattaData(data)}
                                </p>
                                <div className="prenotazione-orari">
                                    {orari.map(elemento => (
                                        <button
                                            key={elemento.ora_inizio}
                                            type="button"
                                            className={
                                                "prenotazione-orario" +

                                                (
                                                    orario?.ora_inizio ===
                                                    elemento.ora_inizio
                                                        ? " selezionato"
                                                        : ""
                                                )
                                            }
                                            aria-pressed={
                                                orario?.ora_inizio ===
                                                elemento.ora_inizio
                                            }
                                            aria-label={
                                                `Dalle ${formattaOra(elemento.ora_inizio)} ` +
                                                `alle ${formattaOra(elemento.ora_fine)}`
                                            }
                                            disabled={campiDisabilitati}
                                            onClick={() => {
                                                setOrario(elemento);
                                                setErrore("");
                                            }}
                                        >
                                            <Clock size={16} />
                                            {
                                                formattaOra(
                                                    elemento.ora_inizio
                                                )
                                            }
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}
                    </section>
                </div>


                {/* Riepilogo e conferma */}
                <aside className="prenotazione-laterale">
                    <section className="card prenotazione-riepilogo-card">
                        <div className="prenotazione-titolo">
                            <span className="prenotazione-numero">
                                4
                            </span>
                            <h2>Riepilogo</h2>
                        </div>
                        <div className="prenotazione-riepilogo">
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
                                    {data
                                        ? formattaData(data)
                                        : "Da selezionare"}
                                </strong>
                            </div>
                            <div>
                                <span>Orario</span>
                                <strong>
                                    {orario
                                        ? (
                                            formattaOra(orario.ora_inizio) +
                                            " - " +
                                            formattaOra(orario.ora_fine)
                                        )
                                        : "Da selezionare"}
                                </strong>
                            </div>
                            <div>
                                <span>Durata</span>
                                <strong>
                                    {esameSelezionato
                                        ? `${esameSelezionato.durata_minuti} minuti`
                                        : "-"}
                                </strong>
                            </div>
                            <div>
                                <span>Medico</span>
                                <strong>
                                    Assegnazione automatica
                                </strong>
                            </div>
                            <div className="prenotazione-totale">
                                <span>Costo della prestazione</span>
                                <strong>
                                    {esameSelezionato
                                        ? formattaPrezzo(
                                            esameSelezionato.prezzo
                                        )
                                        : "-"}
                                </strong>
                            </div>
                        </div>
                        <div className="prenotazione-nota">
                            <Info size={20} />
                            <p>
                                Il medico verrà assegnato
                                automaticamente in base
                                alle disponibilità e alle
                                competenze richieste.
                            </p>
                        </div>
                        {errore && (
                            <div className="prenotazione-errore">
                                <Messaggio
                                    tipo="danger"
                                    onChiudi={() => setErrore("")}
                                >
                                    {errore}
                                </Messaggio>
                            </div>
                        )}

                        <Pulsante
                            intero
                            disabilitato={
                                campiDisabilitati ||
                                !esameSelezionato ||
                                !data ||
                                !orario ||
                                !disponibilitaVerificata
                            }
                            onClick={confermaPrenotazione}
                        >
                            <CalendarCheck size={20} />
                            {invio
                                ? "Prenotazione in corso..."
                                : "Conferma prenotazione"}
                        </Pulsante>

                        <div className="prenotazione-sicurezza">
                            <ShieldCheck size={18} />
                            <span>
                                Disponibilità verificata
                                dal sistema alla conferma.
                            </span>
                        </div>
                    </section>
                    <section className="card prenotazione-avviso">
                        <CalendarDays size={24} />
                        <div>
                            <h3>Informazioni utili</h3>
                            <p>
                                Potrai annullare la
                                prenotazione dalla tua
                                area personale fino a
                                48 ore dall'appuntamento.
                            </p>
                        </div>
                    </section>
                </aside>
            </div>
        </div>
    );
}

export default NuovaPrenotazione;
