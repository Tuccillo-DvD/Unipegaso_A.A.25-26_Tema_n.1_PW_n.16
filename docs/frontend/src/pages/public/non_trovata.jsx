import { Link } from "react-router-dom";
import {
    FileQuestion,
    Home,
    ArrowLeft,
    LogIn,
    Phone,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import { percorsoDashboard } from "../../routes/percorsiruoli";


/* Pagina di errore 404 */
function NonTrovata() {

    const { utente, autenticato } =
        useAutenticazione();
    return (

        <section
            className="pagina-errore"
            aria-labelledby="titolo-errore"
        >
            <div className="pagina-errore-contenuto">
                <div className="pagina-errore-icona">
                    <FileQuestion
                        size={54}
                        strokeWidth={1.5}
                        aria-hidden="true"
                    />
                </div>
                <div
                    className="pagina-errore-codice"
                    aria-hidden="true"
                >
                    404
                </div>

                <h1 id="titolo-errore">
                    Pagina non trovata
                </h1>
                <p className="pagina-errore-descrizione">
                    La pagina che stai cercando non esiste
                    oppure non è più disponibile.
                </p>
                <div className="pagina-errore-azioni">
                    <Link
                        to="/"
                        className="btn btn-primary"
                    >
                        <Home size={20} />
                        Torna alla homepage
                    </Link>
                    {autenticato ? (

                        <Link
                            to={percorsoDashboard(utente.ruolo)}
                            className="btn btn-outline"
                        >
                            <ArrowLeft size={20} />
                            Torna alla tua area
                        </Link>
                    ) : (

                        <Link
                            to="/login"
                            className="btn btn-outline"
                        >
                            <LogIn size={20} />
                            Accedi
                        </Link>
                    )}
                </div>
                <div className="pagina-errore-assistenza">
                    <p>Hai bisogno di assistenza?</p>
                    <Link to="/contatti">
                        <Phone size={17} />
                        Contatta la segreteria
                    </Link>
                </div>
            </div>
        </section>
    );
}
export default NonTrovata;