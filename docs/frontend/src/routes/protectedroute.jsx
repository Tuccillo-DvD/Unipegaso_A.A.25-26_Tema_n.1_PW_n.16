import {
    Navigate,
    Outlet,
} from "react-router-dom";

import useAutenticazione from "../context/useautenticazione";
import Caricamento from "../components/caricamento";
import { percorsoDashboard } from "./percorsiruoli";

function ProtectedRoute({ ruoli = [] }) {

    const {
        utente,
        autenticato,
        inCaricamento,
    } = useAutenticazione();

    // Attesa della verifica della sessione
    if (inCaricamento) {
        return (
            <Caricamento
                messaggio="Verifica della sessione..."
            />
        );
    }

    // Utente non autenticato
    if (!autenticato) {
        return <Navigate to="/login" replace />;
    }

    // Utente autenticato ma non autorizzato
    if (
        ruoli.length > 0 &&
        !ruoli.includes(utente.ruolo)
    ) {
        return (
            <Navigate
                to={percorsoDashboard(utente.ruolo)}
                replace
            />
        );
    }

    // Accesso consentito
    return <Outlet />;
}

export default ProtectedRoute;
