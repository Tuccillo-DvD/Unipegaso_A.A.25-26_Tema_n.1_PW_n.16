import {
    useState,
    useEffect,
} from "react";

import { Link } from "react-router-dom";

import {
    Stethoscope,
    ClipboardPlus,
    CalendarPlus,
    Clock,
    Search,
    SearchX,
    RotateCcw,
    ArrowRight,
} from "lucide-react";

import { recuperaEsami } from "../../services/esami";
import { recuperaSpecializzazioni } from "../../services/specializzazioni";
import useAutenticazione from "../../context/useautenticazione";
import { percorsoDashboard } from "../../routes/percorsiruoli";
import Caricamento from "../../components/caricamento";
import Messaggio from "../../components/messaggio";
import Pulsante from "../../components/pulsante";


/* Formattazione del prezzo */
function formattaPrezzo(prezzo) {

    return new Intl.NumberFormat("it-IT", {
        style: "currency",
        currency: "EUR",
    }).format(Number(prezzo));
}


/* Pagina dei servizi */
function Servizi() {

    const {
        utente,
        autenticato,
    } = useAutenticazione();


    /* Stato dei dati */
    const [esami, setEsami] = useState([]);
    const [
        specializzazioni,
        setSpecializzazioni,
    ] = useState([]);

    const [inCaricamento, setInCaricamento] =
        useState(true);
    const [errore, setErrore] = useState("");


    /* Stato dei filtri */
    const [ricerca, setRicerca] = useState("");


    /* Gestione del nuovo tentativo */
    const [tentativo, setTentativo] = useState(0);


    /* Recupero dei dati dal backend */
    useEffect(() => {

        const controller = new AbortController();
        async function caricaDati() {

            setInCaricamento(true);
            setErrore("");

            try {

                const [
                    datiEsami,
                    datiSpecializzazioni,
                ] = await Promise.all([

                    recuperaEsami(
                        controller.signal
                    ),

                    recuperaSpecializzazioni(
                        controller.signal
                    ),

                ]);

                if (!controller.signal.aborted) {

                    setEsami(
                        datiEsami.filter(
                            esame => esame.attivo
                        )
                    );

                    setSpecializzazioni(
                        [...datiSpecializzazioni].sort(
                            (a, b) => a.nome.localeCompare(
                                b.nome,
                                "it"
                            )
                        )
                    );

                }

            } catch (errore) {

                if (!controller.signal.aborted) {

                    setErrore(errore.message);

                }

            } finally {

                if (!controller.signal.aborted) {

                    setInCaricamento(false);

                }

            }
        }


        caricaDati();
        return () => controller.abort();

    }, [tentativo]);


    /* Ricerca esami */
    const testoRicerca = ricerca
        .trim()
        .toLowerCase();
    const esamiFiltrati = esami.filter(esame => {

        const nome = esame.nome.toLowerCase();
        const descrizione = (
            esame.descrizione || ""
        ).toLowerCase();

        return (
            nome.includes(testoRicerca) ||
            descrizione.includes(testoRicerca)
        );

    });

    /* Ripristino dei filtri */
    function azzeraFiltri() {

        setRicerca("");
    }


    /* Destinazione del pulsante di prenotazione */
    function percorsoPrenotazione(idEsame) {

        if (!autenticato) {
            return "/login";
        }

        if (utente.ruolo === "PAZIENTE") {

            return (
                "/paziente/nuova-prenotazione" +
                `?id_esame=${idEsame}`
            );

        }

        if (utente.ruolo === "SEGRETERIA") {

            return (
                "/segreteria/nuova-prenotazione" +
                `?id_esame=${idEsame}`
            );

        }

        return percorsoDashboard(utente.ruolo);
    }


    return (

        <div className="pagina-servizi">

            {/* Intestazione della pagina */}

            <section className="servizi-hero">

                <div className="container">

                    <span className="servizi-sopratitolo">
                        Le nostre prestazioni
                    </span>

                    <h1>
                        Servizi ed esami diagnostici
                    </h1>

                    <p>
                        Scopri le specializzazioni del
                        Centro Polidiagnostico Pio X
                        e consulta gli esami disponibili,
                        i relativi costi e le durate previste.
                    </p>

                </div>

            </section>


            {/* Indicatore di caricamento */}
            {inCaricamento ? (

                <Caricamento
                    messaggio="Caricamento delle prestazioni..."
                />

            ) : errore ? (

                <div className="container servizi-errore">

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

                    {/* Specializzazioni del centro */}
                    <section className="servizi-sezione">
                        <div className="container">
                            <div className="servizi-titolo">
                                <h2>
                                    Le nostre specializzazioni
                                </h2>
                                <p>
                                    Consulta le aree
                                    specialistiche del centro.
                                </p>
                            </div>
                            {specializzazioni.length === 0 ? (

                                <Messaggio tipo="info">
                                    Nessuna specializzazione
                                    disponibile.
                                </Messaggio>

                            ) : (

                                <div className="griglia-specializzazioni">
                                    {specializzazioni.map(
                                        specializzazione => (

                                            <article
                                                key={
                                                    specializzazione.id_specializzazione
                                                }
                                                className="card scheda-specializzazione"
                                            >

                                                <div className="servizi-icona">
                                                    <Stethoscope
                                                        size={28}
                                                        aria-hidden="true"
                                                    />
                                                </div>
                                                <h3>
                                                    {specializzazione.nome}
                                                </h3>
                                                <p>
                                                    {
                                                        specializzazione.descrizione ||
                                                        "Descrizione non disponibile."
                                                    }
                                                </p>
                                            </article>
                                        )
                                    )}
                                </div>
                            )}
                        </div>
                    </section>


                    {/* Catalogo degli esami */}
                    <section className="servizi-sezione servizi-catalogo">
                        <div className="container">
                            <div className="servizi-titolo">
                                <h2>
                                    Catalogo degli esami
                                </h2>
                                <p>
                                    Cerca la prestazione
                                    diagnostica di cui hai bisogno.
                                </p>
                            </div>

                            {/* Filtri di ricerca */}
                            <div className="card servizi-filtri">
                                <div className="form-group">
                                    <label
                                        htmlFor="ricerca-esame"
                                        className="form-label"
                                    >
                                        Cerca un esame
                                    </label>
                                    <div className="campo-ricerca">
                                        <Search
                                            size={20}
                                            aria-hidden="true"
                                        />
                                        <input
                                            id="ricerca-esame"
                                            type="search"
                                            className="form-control"
                                            placeholder="Nome o descrizione..."
                                            value={ricerca}
                                            onChange={evento =>
                                                setRicerca(
                                                    evento.target.value
                                                )
                                            }
                                        />
                                    </div>
                                </div>

                                <Pulsante
                                    variante="outline"
                                    onClick={azzeraFiltri}
                                >
                                    <RotateCcw size={18} />
                                    Azzera filtri
                                </Pulsante>
                            </div>

                            {/* Numero dei risultati */}
                            <p
                                className="servizi-risultati"
                                aria-live="polite"
                            >
                                {esamiFiltrati.length}
                                {" "}
                                {esamiFiltrati.length === 1
                                    ? "esame trovato"
                                    : "esami trovati"}
                            </p>


                            {/* Elenco degli esami */}
                            {esamiFiltrati.length === 0 ? (

                                <div className="card servizi-vuoto">
                                    <SearchX size={48} />
                                    <h3>
                                        Nessun esame trovato
                                    </h3>
                                    <p>
                                        Prova a modificare
                                        i criteri di ricerca.
                                    </p>
                                    <Pulsante
                                        variante="outline"
                                        onClick={azzeraFiltri}
                                    >
                                        Mostra tutti gli esami
                                    </Pulsante>
                                </div>
                            ) : (

                                <div className="griglia-esami">
                                    {esamiFiltrati.map(esame => (

                                        <article
                                            key={esame.id_esame}
                                            className="card scheda-esame"
                                        >
                                            <div className="servizi-icona">
                                                <ClipboardPlus
                                                    size={28}
                                                    aria-hidden="true"
                                                />
                                            </div>

                                            <h3>{esame.nome}</h3>
                                            <p className="esame-descrizione">
                                                {
                                                    esame.descrizione ||
                                                    "Descrizione non disponibile."
                                                }
                                            </p>


                                            <div className="esame-informazioni">
                                                <span className="esame-durata">
                                                    <Clock
                                                        size={18}
                                                        aria-hidden="true"
                                                    />
                                                    {esame.durata_minuti}
                                                    {" "}minuti
                                                </span>
                                                <strong className="esame-prezzo">
                                                    {
                                                        formattaPrezzo(
                                                            esame.prezzo
                                                        )
                                                    }
                                                </strong>
                                            </div>

                                            <Link
                                                to={percorsoPrenotazione(
                                                    esame.id_esame
                                                )}
                                                className="btn btn-primary btn-block"
                                            >
                                                <CalendarPlus size={18} />

                                                {autenticato &&
                                                    ![
                                                        "PAZIENTE",
                                                        "SEGRETERIA",
                                                    ].includes(utente.ruolo)
                                                    ? "Vai alla tua area"
                                                    : "Prenota esame"}
                                            </Link>
                                        </article>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                </>
            )}


            {/* Collegamento alla segreteria */}
            <section className="servizi-assistenza">
                <div className="container servizi-assistenza-contenuto">
                    <div>
                        <h2>
                            Hai bisogno di informazioni?
                        </h2>
                        <p>
                            Contatta la segreteria per
                            informazioni sulle prestazioni
                            diagnostiche.
                        </p>
                    </div>
                    <Link
                        to="/contatti"
                        className="btn btn-outline"
                    >
                        Contatta la segreteria
                        <ArrowRight size={18} />
                    </Link>
                </div>
            </section>
        </div>
    );
}

export default Servizi;