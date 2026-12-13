import { Link } from "react-router-dom";
import {
    Phone,
    Mail,
    MapPin,
    Clock,
    CircleHelp,
    ChevronDown,
    CalendarPlus,
    Info,
} from "lucide-react";

import contatti from "../../config/contatti";

/* FAQ */
const domandeFrequenti = [

    {
        domanda: "Come posso prenotare un esame?",
        risposta:
            "Registrati come paziente, accedi alla tua " +
            "area personale e seleziona l'esame, " +
            "la data e uno degli orari disponibili.",
    },

    {
        domanda: "Come posso annullare una prenotazione?",
        risposta:
            "Puoi annullare una prenotazione " +
            "dalla tua area personale con almeno 48 ore " +
            "di preavviso dall'appuntamento." +
            " In caso contrario, contatta la segreteria.",
    },

    {
        domanda: "Posso scegliere il medico per un esame?",
        risposta:
            "Il medico viene assegnato automaticamente " +
            "dal sistema in base alle competenze, " +
            "ai turni di lavoro e alle prenotazioni " +
            "già presenti.",
    },

    {
        domanda: "Come posso consultare i miei referti?",
        risposta:
            "Accedi alla tua area personale e apri " +
            "la sezione I miei referti. Quando il " +
            "medico avrà caricato il documento, " +
            "potrai scaricarlo in formato PDF.",
    },

    {
        domanda: "La registrazione è gratuita?",
        risposta:
            "Sì, la creazione di un account sulla " +
            "piattaforma è gratuita. "
    },

];


/* Pagina dei contatti */
function Contatti() {

    return (

        <div className="pagina-contatti">
            <section className="contatti-hero">
                <div className="container">
                    <span className="contatti-sopratitolo">
                        Siamo a tua disposizione
                    </span>
                    <h1>Contatti e assistenza</h1>
                    <p>
                        Contatta la segreteria del
                        Centro Polidiagnostico Pio X
                        per informazioni sulle prestazioni
                        diagnostiche, sulle prenotazioni
                        e sull'utilizzo della piattaforma.
                    </p>
                </div>
            </section>


            {/* Recapiti della segreteria */}
            <section className="contatti-sezione">
                <div className="container">
                    <div className="contatti-titolo">
                        <h2>Contatta la segreteria</h2>
                        <p>
                            Consulta i nostri recapiti
                            e gli orari di apertura.
                        </p>
                    </div>

                    <div className="griglia-contatti">
                        <article className="card scheda-contatto">
                            <div className="contatti-icona">
                                <Phone size={28} />
                            </div>
                            <h3>Telefono</h3>
                            <p>
                                Informazioni e assistenza
                                telefonica.
                            </p>
                            <strong>
                                {contatti.telefono}
                            </strong>
                        </article>

                        <article className="card scheda-contatto">
                            <div className="contatti-icona">
                                <Mail size={28} />
                            </div>
                            <h3>Email</h3>
                            <p>
                                Richieste di informazioni
                                alla segreteria.
                            </p>
                            <strong>
                                {contatti.email}
                            </strong>
                        </article>


                        {/* Indirizzo */}
                        <article className="card scheda-contatto">

                            <div className="contatti-icona">
                                <MapPin size={28} />
                            </div>
                            <h3>Sede del centro</h3>

                            <p>
                                Centro Polidiagnostico Pio X
                            </p>

                            <strong>
                                {contatti.indirizzo}
                            </strong>

                        </article>


                        {/* Orari di apertura */}
                        <article className="card scheda-contatto">
                            <div className="contatti-icona">
                                <Clock size={28} />
                            </div>
                            <h3>Orari di apertura</h3>
                            <p>
                                Consulta gli orari
                                di apertura.
                            </p>
                            <a href="#orari-segreteria">
                                Visualizza gli orari
                            </a>
                        </article>
                    </div>
                </div>
            </section>


            {/* Orari della segreteria */}
            <section
                id="orari-segreteria"
                className="contatti-sezione contatti-alternativa"
            >
                <div className="container">
                    <div className="contatti-titolo">
                        <h2>Orari della segreteria</h2>
                        <p>
                            Disponibilità del servizio
                            di assistenza.
                        </p>
                    </div>

                    <div className="card contatti-orari">
                        {contatti.orari.map(orario => (
                            <div
                                key={orario.giorni}
                                className="contatti-riga-orario"
                            >
                                <span>
                                    {orario.giorni}
                                </span>
                                <strong
                                    className={
                                        orario.apertura === "Chiuso"
                                            ? "text-danger"
                                            : "text-success"
                                    }
                                >
                                    {orario.apertura}
                                </strong>
                            </div>
                        ))}
                    </div>


                    <div className="contatti-nota">
                        <Info
                            size={20}
                            aria-hidden="true"
                        />
                        <p>
                            La piattaforma consente di
                            consultare gli esami e gestire
                            le prenotazioni online anche
                            al di fuori degli orari
                            della segreteria.
                        </p>
                    </div>
                </div>
            </section>


            {/* FAQ */}
            <section className="contatti-sezione">
                <div className="container">
                    <div className="contatti-titolo">
                        <h2>Domande frequenti</h2>
                        <p>
                            Trova rapidamente le risposte
                            alle domande più comuni.
                        </p>
                    </div>


                    <div className="contatti-faq">
                        {domandeFrequenti.map(elemento => (
                            <details
                                key={elemento.domanda}
                                className="card contatti-domanda"
                            >
                                <summary>
                                    <CircleHelp
                                        size={22}
                                        aria-hidden="true"
                                    />
                                    <span>
                                        {elemento.domanda}
                                    </span>
                                    <ChevronDown
                                        size={20}
                                        className="contatti-freccia"
                                        aria-hidden="true"
                                    />
                                </summary>
                                <p>
                                    {elemento.risposta}
                                </p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>


            {/* Collegamento ai servizi */}
            <section className="contatti-invito">
                <div className="container contatti-invito-contenuto">
                    <div>
                        <h2>Vuoi prenotare un esame?</h2>
                        <p>
                            Consulta il catalogo delle
                            prestazioni diagnostiche
                            disponibili.
                        </p>
                    </div>
                    <Link
                        to="/servizi"
                        className="btn btn-primary"
                    >
                        <CalendarPlus size={20} />
                        Consulta gli esami
                    </Link>
                </div>
            </section>

        </div>

    );
}

export default Contatti;
