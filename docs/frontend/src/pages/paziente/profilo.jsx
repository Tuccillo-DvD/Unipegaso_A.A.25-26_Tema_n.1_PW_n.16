import { Link } from "react-router-dom";
import {
    UserRound,
    Contact,
    ShieldCheck,
    Info,
    Phone,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import {
    formattaData,
} from "../../utils/formattazione";


/* Visualizzazione delle informazioni */
function CampoProfilo({ titolo, valore }) {

    return (

        <div className="profilo-campo">
            <span>
                {titolo}
            </span>
            <strong>
                {valore ?? "Non disponibile"}
            </strong>
        </div>
    );
}


/* Profilo personale del paziente */
function Profilo() {

    const { utente } = useAutenticazione();
    const iniziali = (

        (utente.nome?.charAt(0) || "") +
        (utente.cognome?.charAt(0) || "")
    ).toUpperCase();


    /* Dati anagrafici disponibili */
    const datiAnagrafici = {

        codice_fiscale: utente.codice_fiscale,
        data_nascita: utente.data_nascita,
        telefono: utente.telefono,
        indirizzo: utente.indirizzo,
    };


    /* Verifica della presenza dei dati */
    const datiCompleti = Object.values(
        datiAnagrafici
    ).every(
        valore => valore !== undefined
    );


    /* Stato dell'account */
    const statoAccount =
        typeof utente.attivo === "boolean"
            ? (
                utente.attivo
                    ? "Attivo"
                    : "Non attivo"
            )
            : "Non disponibile";

    return (

        <div className="dashboard">
            <div className="dashboard-titolo">
                <h1>Il mio profilo</h1>
                <p>
                    Consulta le tue informazioni
                    personali e i dati del tuo account.
                </p>
            </div>

            {/* Riepilogo dell'utente */}
            <section className="card profilo-intestazione">
                <div
                    className="profilo-avatar"
                    aria-hidden="true"
                >
                    {iniziali}
                </div>
                <div className="profilo-identita">
                    <h2>
                        {utente.nome}
                        {" "}
                        {utente.cognome}
                    </h2>
                    <p>
                        {utente.email}
                    </p>
                    <div className="profilo-badge">
                        <span className="badge profilo-ruolo">
                            Paziente
                        </span>
                        {typeof utente.attivo === "boolean" && (
                            <span
                                className={

                                    "badge " +
                                    (
                                        utente.attivo
                                            ? "profilo-attivo"
                                            : "profilo-inattivo"
                                    )
                                }
                            >
                                {statoAccount}
                            </span>
                        )}
                    </div>
                </div>
            </section>

            {/* Dati anagrafici */}
            <section className="card profilo-sezione">
                <div className="profilo-sezione-titolo">
                    <UserRound size={24} />
                    <h2>Dati anagrafici</h2>
                </div>
                <div className="profilo-griglia">
                    <CampoProfilo
                        titolo="Nome"
                        valore={utente.nome}
                    />
                    <CampoProfilo
                        titolo="Cognome"
                        valore={utente.cognome}
                    />
                    <CampoProfilo
                        titolo="Codice fiscale"
                        valore={
                            datiAnagrafici.codice_fiscale
                        }
                    />
                    <CampoProfilo
                        titolo="Data di nascita"
                        valore={
                            datiAnagrafici.data_nascita
                                ? formattaData(
                                    datiAnagrafici.data_nascita
                                )
                                : "Non disponibile"
                        }
                    />
                </div>
            </section>


            {/* Recapiti personali */}
            <section className="card profilo-sezione">
                <div className="profilo-sezione-titolo">
                    <Contact size={24} />
                    <h2>Recapiti</h2>
                </div>
                <div className="profilo-griglia">
                    <CampoProfilo
                        titolo="Email"
                        valore={utente.email}
                    />
                    <CampoProfilo
                        titolo="Telefono"
                        valore={
                            datiAnagrafici.telefono === undefined
                                ? "Non disponibile"
                                : datiAnagrafici.telefono ||
                                  "Non specificato"
                        }
                    />
                    <CampoProfilo
                        titolo="Indirizzo"
                        valore={
                            datiAnagrafici.indirizzo === undefined
                                ? "Non disponibile"
                                : datiAnagrafici.indirizzo ||
                                  "Non specificato"
                        }
                    />
                </div>
            </section>


            {/* Informazioni dell'account */}
            <section className="card profilo-sezione">
                <div className="profilo-sezione-titolo">
                    <ShieldCheck size={24} />
                    <h2>Informazioni account</h2>
                </div>
                <div className="profilo-griglia">
                    <CampoProfilo
                        titolo="Identificativo utente"
                        valore={utente.id_utente}
                    />
                    <CampoProfilo
                        titolo="Ruolo"
                        valore="Paziente"
                    />
                    <CampoProfilo
                        titolo="Stato account"
                        valore={statoAccount}
                    />
                    <CampoProfilo
                        titolo="Data di registrazione"
                        valore={
                            utente.data_creazione
                                ? formattaData(
                                    utente.data_creazione
                                )
                                : "Non disponibile"
                        }
                    />
                </div>
            </section>

            {/* Informazioni non disponibili */}
            {!datiCompleti && (

                <section className="profilo-nota">
                    <Info size={22} />
                    <div>
                        <h3>
                            Disponibilità delle informazioni
                        </h3>
                        <p>
                            Alcuni dati anagrafici non
                            sono disponibili in questa
                            schermata.
                        </p>
                    </div>
                </section>
            )}


            {/* Assistenza della segreteria */}
            <section className="profilo-nota">
                <Info size={24} />
                <div>
                    <h3>
                        Hai bisogno di modificare i tuoi dati?
                    </h3>
                    <p>
                        Per eventuali aggiornamenti delle
                        informazioni personali o per
                        ricevere assistenza sul tuo account,
                        contatta la segreteria del centro.
                    </p>
                    <Link
                        to="/contatti"
                        className="btn btn-outline"
                    >
                        <Phone size={18} />
                        Contatta la segreteria
                    </Link>
                </div>
            </section>
        </div>
    );
}

export default Profilo;
