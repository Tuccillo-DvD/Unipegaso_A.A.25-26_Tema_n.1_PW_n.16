import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu, X, CircleUserRound } from "lucide-react";
import Logo from "../components/logo";
import MenuLaterale from "../components/menulaterale";
import useAutenticazione from "../context/useautenticazione";


function Riservato() {

    const [menuAperto, setMenuAperto] = useState(false);

    const {
        utente,
        logout,
    } = useAutenticazione();


    return (

        <div className="layout-riservato">

            <header className="intestazione-riservata">

                <div className="intestazione-riservata-sinistra">

                    <button
                        type="button"
                        className="menu-mobile"
                        onClick={() => setMenuAperto(!menuAperto)}
                        aria-label={menuAperto
                            ? "Chiudi menu"
                            : "Apri menu"}
                        aria-expanded={menuAperto}
                        aria-controls="menu-laterale"
                    >
                        {menuAperto
                            ? <X size={26} />
                            : <Menu size={26} />}
                    </button>

                    <Logo />

                </div>

                <div className="utente-intestazione">

                    <CircleUserRound size={32} />

                    <div className="utente-intestazione-dati">

                        <strong>
                            {utente.nome} {utente.cognome}
                        </strong>

                        <span>{utente.ruolo}</span>

                    </div>

                </div>

            </header>

            <div className="corpo-riservato">

                {menuAperto && (

                    <button
                        type="button"
                        className="sfondo-menu"
                        aria-label="Chiudi menu laterale"
                        onClick={() => setMenuAperto(false)}
                    />

                )}

                <MenuLaterale
                    ruolo={utente.ruolo}
                    aperto={menuAperto}
                    onNavigazione={() => setMenuAperto(false)}
                    onLogout={logout}
                />

                <main className="contenuto-riservato">

                    <Outlet />

                </main>

            </div>

        </div>

    );
}

export default Riservato;