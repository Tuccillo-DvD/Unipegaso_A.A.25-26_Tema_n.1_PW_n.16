import { NavLink, Link } from "react-router-dom";

import {
    LayoutDashboard,
    CalendarPlus,
    CalendarDays,
    FileText,
    UserRound,
    Users,
    Clock,
    LogOut,
    House,
} from "lucide-react";

const menuRuoli = {
    PAZIENTE: [
        {
            nome: "Dashboard",
            percorso: "/paziente",
            icona: LayoutDashboard,
        },
        {
            nome: "Nuova prenotazione",
            percorso: "/paziente/nuova-prenotazione",
            icona: CalendarPlus,
        },
        {
            nome: "Le mie prenotazioni",
            percorso: "/paziente/prenotazioni",
            icona: CalendarDays,
        },
        {
            nome: "I miei referti",
            percorso: "/paziente/referti",
            icona: FileText,
        },
        {
            nome: "Profilo",
            percorso: "/paziente/profilo",
            icona: UserRound,
        },
    ],

    MEDICO: [
        {
            nome: "Dashboard",
            percorso: "/medico",
            icona: LayoutDashboard,
        },
        {
            nome: "Appuntamenti",
            percorso: "/medico/appuntamenti",
            icona: CalendarDays,
        },
        {
            nome: "I miei pazienti",
            percorso: "/medico/pazienti",
            icona: Users,
        },
        {
            nome: "Referti",
            percorso: "/medico/referti",
            icona: FileText,
        },
        {
            nome: "I miei turni",
            percorso: "/medico/turni",
            icona: Clock,
        },
    ],

    SEGRETERIA: [
        {
            nome: "Dashboard",
            percorso: "/segreteria",
            icona: LayoutDashboard,
        },
        {
            nome: "Prenotazioni",
            percorso: "/segreteria/prenotazioni",
            icona: CalendarDays,
        },
        {
            nome: "Nuova prenotazione",
            percorso: "/segreteria/nuova-prenotazione",
            icona: CalendarPlus,
        },
        {
            nome: "Anagrafica pazienti",
            percorso: "/segreteria/pazienti",
            icona: Users,
        },
    ],

    ADMIN: [
        {
            nome: "Dashboard",
            percorso: "/admin",
            icona: LayoutDashboard,
        },
        {
            nome: "Utenti",
            percorso: "/admin/utenti",
            icona: Users,
        },
    ],
};

const nomiRuoli = {
    PAZIENTE: "Paziente",
    MEDICO: "Medico",
    SEGRETERIA: "Segreteria",
    ADMIN: "Amministratore",
};

function MenuLaterale({
    ruolo,
    aperto = false,
    onNavigazione,
    onLogout,
}) {
    const voci = menuRuoli[ruolo] || [];

    return (
        <aside
            id="menu-laterale"
            className={`menu-laterale ${
                aperto ? "aperto" : ""
            }`}
        >
            <div className="menu-laterale-titolo">
                Area {nomiRuoli[ruolo] || "riservata"}
            </div>

            <nav
                className="menu-laterale-voci"
                aria-label="Navigazione area riservata"
            >
                {voci.map((voce, indice) => {
                    const Icona = voce.icona;

                    return (
                        <NavLink
                            key={voce.percorso}
                            to={voce.percorso}
                            end={indice === 0}
                            onClick={onNavigazione}
                            className={({ isActive }) =>
                                `voce-menu ${
                                    isActive ? "attiva" : ""
                                }`
                            }
                        >
                            <Icona
                                size={20}
                                aria-hidden="true"
                            />

                            <span>{voce.nome}</span>
                        </NavLink>
                    );
                })}
            </nav>

            <div className="menu-laterale-fondo">
                <Link
                    to="/"
		    className="voce-menu"
		    onClick={onNavigazione}
		>
		    <House size={20} />
		    <span>Torna alla Homepage</span>
		</Link>
                <button
                    type="button"
                    className="voce-menu pulsante-logout"
                    onClick={onLogout}
                >
                    <LogOut size={20} />
                    <span>Esci</span>
                </button>
            </div>
        </aside>
    );
}

export default MenuLaterale;
