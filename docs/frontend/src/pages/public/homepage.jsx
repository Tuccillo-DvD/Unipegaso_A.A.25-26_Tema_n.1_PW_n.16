import { Link } from "react-router-dom";
import {
    CalendarPlus,
    CalendarDays,
    FileText,
    ShieldCheck,
    UserPlus,
    ArrowRight,
    HeartPulse,
    CircleCheck,
    Clock,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import { percorsoDashboard } from "../../routes/percorsiruoli";


const serviziDigitali = [
    {
        titolo: "Prenotazioni online",
        descrizione:
            "Consulta gli esami disponibili e prenota " +
            "il tuo appuntamento direttamente online.",
        icona: CalendarPlus,
    },
    {
        titolo: "Gestione appuntamenti",
        descrizione:
            "Visualizza le tue prenotazioni e gestisci " +
            "gli appuntamenti dalla tua area personale.",
        icona: CalendarDays,
    },
    {
        titolo: "Referti digitali",
        descrizione:
            "Consulta e scarica i tuoi referti medici " +
            "in formato PDF.",
        icona: FileText,
    },
    {
        titolo: "Area personale",
        descrizione:
            "Accedi alle tue informazioni attraverso " +
            "un account personale con accesso riservato.",
        icona: ShieldCheck,
    },
];


const passaggi = [
    {
        titolo: "Crea il tuo account",
        descrizione:
            "Registrati inserendo i tuoi dati anagrafici.",
        icona: UserPlus,
    },
    {
        titolo: "Prenota un esame",
        descrizione:
            "Seleziona l'esame, la data e uno " +
            "degli orari disponibili.",
        icona: CalendarPlus,
    },
    {
        titolo: "Consulta il referto",
        descrizione:
            "Dopo l'esame, accedi alla tua area " +
            "personale per consultare il referto, " +
            "quando disponibile.",
        icona: FileText,
    },
];


function Homepage() {

    const {
        utente,
        autenticato,
    } = useAutenticazione();
    const destinazione = autenticato
        ? percorsoDashboard(utente.ruolo)
        : "/login";
    const destinazionePrenotazione = autenticato
        && utente.ruolo === "PAZIENTE"
        ? "/paziente/nuova-prenotazione"
        : destinazione;
    return (

        <div className="homepage">
            <section className="home-hero">
                <div className="container home-hero-contenuto">
                    <div className="home-hero-testo">
                        <span className="home-sopratitolo">
                            La tua salute, a portata di click
                        </span>
                        <h1>
                            Il tuo centro diagnostico,
                            sempre con te.
                        </h1>
                        <p>
                            Benvenuto nella Piattaforma CPD PIO X,
                            il servizio digitale del Centro
                            Polidiagnostico Pio X per prenotare
                            esami diagnostici, gestire gli
                            appuntamenti e consultare i referti
                            direttamente online.
                        </p>
                        <div className="home-hero-azioni">

                            <Link
                                to={destinazionePrenotazione}
                                className="btn btn-primary"
                            >
                                <CalendarPlus size={20} />
                                {autenticato &&
                                    utente.ruolo !== "PAZIENTE"
                                    ? "Accedi alla tua area"
                                    : "Prenota un esame"}
                            </Link>
                            <Link
                                to="/servizi"
                                className="btn btn-outline"
                            >
                                Scopri i servizi
                                <ArrowRight size={18} />
                            </Link>
                        </div>
                        <div className="home-hero-vantaggi">
                            <span>
                                <CircleCheck size={18} />
                                Prenotazioni online
                            </span>
                            <span>
                                <CircleCheck size={18} />
                                Referti digitali
                            </span>
                        </div>
                    </div>


                    {/* Elemento grafico principale */}
                    <div
                        className="home-hero-grafica"
                        aria-hidden="true"
                    >
                        <div className="home-cerchio">
                            <div className="home-scheda-grafica">
                                <div className="home-icona-principale">
                                    <HeartPulse size={100} />
                                </div>
                                <h2>CPD PIO X</h2>
                                <p>
                                    La tua salute, la nostra priorità
                                </p>
                                <div className="home-grafica-elementi">
                                    <CalendarDays size={28} />
                                    <FileText size={28} />
                                    <ShieldCheck size={28} />
                                </div>
                            </div>
                            <div className="home-icona-fluttuante home-icona-alta">
                                <CircleCheck size={30} />
                            </div>
                            <div className="home-icona-fluttuante home-icona-bassa">
                                <Clock size={30} />
                            </div>
                        </div>
                    </div>
                </div>
            </section>


            {/* Servizi digitali */}
            <section className="home-sezione">
                <div className="container">
                    <div className="home-titolo-sezione">
                        <h2>I nostri servizi digitali</h2>
                        <p>
                            Tutto ciò di cui hai bisogno
                            in un'unica piattaforma.
                        </p>
                    </div>
                    <div className="home-griglia-servizi">
                        {serviziDigitali.map(servizio => {

                            const Icona = servizio.icona;
                            return (

                                <article
                                    key={servizio.titolo}
                                    className="card home-servizio"
                                >
                                    <div className="home-icona-servizio">
                                        <Icona size={30} />
                                    </div>
                                    <h3>{servizio.titolo}</h3>
                                    <p>
                                        {servizio.descrizione}
                                    </p>
                                </article>
                            );
                        })}
                    </div>
                </div>
            </section>


            {/* Funzionamento della piattaforma */}
            <section className="home-sezione home-sezione-alternativa">
                <div className="container">
                    <div className="home-titolo-sezione">
                        <h2>Come funziona?</h2>
                        <p>
                            Accedi ai servizi del centro
                            in tre semplici passaggi.
                        </p>
                    </div>
                    <div className="home-griglia-passaggi">
                        {passaggi.map((passaggio, indice) => {

                            const Icona = passaggio.icona;
                            return (

                                <article
                                    key={passaggio.titolo}
                                    className="home-passaggio"
                                >
                                    <div className="home-passaggio-icona">
                                        <Icona size={36} />
                                        <span className="home-numero-passaggio">
                                            {indice + 1}
                                        </span>
                                    </div>
                                    <h3>{passaggio.titolo}</h3>
                                    <p>
                                        {passaggio.descrizione}
                                    </p>
                                </article>
                            );
                        })}
                    </div>
                </div>
            </section>


            {/* Vantaggi della piattaforma */}
            <section className="home-sezione">
                <div className="container home-vantaggi">
                    <div>
                        <span className="home-sopratitolo">
                            Semplicità e velocità
                        </span>
                        <h2>
                            Meno attese, più tempo per te
                        </h2>
                        <p>
                            La digitalizzazione dei servizi
                            semplifica la comunicazione
                            tra pazienti e medici,
                            riducendo la necessità di recarsi
                            presso il centro per le attività
                            amministrative.
                        </p>
                    </div>
                    <div className="home-elenco-vantaggi">
                        <div>
                            <CircleCheck size={24} />
                            Prenotazioni senza recarsi in segreteria
                        </div>
                        <div>
                            <CircleCheck size={24} />
                            Consultazione degli orari disponibili
                        </div>
                        <div>
                            <CircleCheck size={24} />
                            Assegnazione automatica del medico
                        </div>
                        <div>
                            <CircleCheck size={24} />
                            Accesso online ai referti
                        </div>
                        <div>
                            <CircleCheck size={24} />
                            Gestione centralizzata degli appuntamenti
                        </div>
                    </div>
                </div>
            </section>


            {/* Invito alla registrazione o all'accesso */}
            <section className="home-invito">
                <div className="container">
                    <h2>
                        Inizia a utilizzare la piattaforma
                    </h2>
                    <p>
                        {autenticato
                            ? "Accedi alla tua area personale."
                            : "Crea il tuo account e accedi " +
                              "ai servizi digitali del centro."}
                    </p>
                    <div className="home-invito-azioni">
                        {autenticato ? (

                            <Link
                                to={destinazione}
                                className="btn btn-bianco"
                            >
                                La mia area
                                <ArrowRight size={18} />
                            </Link>
                        ) : (
                            <>
                                <Link
                                    to="/registrazione"
                                    className="btn btn-bianco"
                                >
                                    <UserPlus size={20} />
                                    Registrati ora
                                </Link>
                                <Link
                                    to="/login"
                                    className="btn btn-outline-bianco"
                                >
                                    Accedi
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </section>
        </div>
    );
}

export default Homepage;
