import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, LogIn, UserPlus } from "lucide-react";
import useAutenticazione from "../context/useautenticazione";
import { percorsoDashboard } from "../routes/percorsiruoli";
import Logo from "./logo";

function Intestazione() {
    const [menuAperto, setMenuAperto] = useState(false);
    const {
        utente,
        autenticato,
    } = useAutenticazione();
    function chiudiMenu() {
        setMenuAperto(false);
    }

    return (
        <header className="intestazione"> 
            <div className="container intestazione-contenuto">

                <Link
                    to="/"
                    onClick={chiudiMenu}
                    aria-label="Vai alla homepage"
                >
                    <Logo />
                </Link>

                <button
                    type="button"
                    className="menu-mobile"
                    onClick={() => setMenuAperto(!menuAperto)}
                    aria-label={menuAperto
                        ? "Chiudi menu"
                        : "Apri menu"}
                    aria-expanded={menuAperto}
                    aria-controls="navigazione-pubblica"
                >
                    {menuAperto
                        ? <X size={26} />
                        : <Menu size={26} />}
                </button>

                <nav
                    id="navigazione-pubblica"
                    className={`navigazione-pubblica ${
                        menuAperto ? "aperta" : ""
                    }`}
                    aria-label="Navigazione principale"
                >
                    <NavLink
                        to="/"
                        end
                        onClick={chiudiMenu}
                    >
                        Home
                    </NavLink>

                    <NavLink
                        to="/servizi"
                        onClick={chiudiMenu}
                    >
                        Servizi ed esami
                    </NavLink>

                    <NavLink
                        to="/contatti"
                        onClick={chiudiMenu}
                    >
                        Contatti
                    </NavLink>

                    <div className="azioni-intestazione">
                        {autenticato ? (
                            <Link
                                to={percorsoDashboard(utente.ruolo)}
                                className="btn btn-primary"
                                onClick={chiudiMenu}
                            >
                                La mia area
			    </Link>
			) : (
			    <>
			        <Link
                                    to="/login"
                                    className="btn btn-outline"
                                    onClick={chiudiMenu}
                                >
                                    <LogIn size={18} />
                                    Accedi
                                </Link>

                                <Link
                            	    to="/registrazione"
                            	    className="btn btn-primary"
                            	    onClick={chiudiMenu}
                        	>
                            	    <UserPlus size={18} />
                            	    Registrati
                        	</Link>
			    </>
			)}
                    </div>
                </nav>
            </div>
        </header>
    );
}

export default Intestazione;
