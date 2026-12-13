const percorsiRuoli = {
    PAZIENTE: "/paziente",
    MEDICO: "/medico",
    SEGRETERIA: "/segreteria",
    ADMIN: "/admin",
};

export function percorsoDashboard(ruolo) {
    return percorsiRuoli[ruolo] || "/";
}
