import {
    useState,
    useEffect,
    useCallback,
} from "react";

import ContestoAutenticazione from "./contesto";

import {
    login as loginAPI,
    recuperaUtente,
} from "../services/autenticazione";


const CHIAVE_TOKEN = "cpd_pio_x_token";


/* Recupero della scadenza del token JWT */
function scadenzaToken(token) {

    try {

        const parte = token.split(".")[1];

        const base64 = parte
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const contenuto = JSON.parse(
            atob(base64)
        );

        if (!Number.isFinite(contenuto.exp)) {
            return null;
        }

        return contenuto.exp * 1000;

    } catch {
        return null;
    }
}


/* Gestione globale dell'autenticazione */
function Autenticazione({ children }) {

    const [token, setToken] = useState(
        () => sessionStorage.getItem(CHIAVE_TOKEN)
    );

    const [utente, setUtente] = useState(null);

    const [inCaricamento, setInCaricamento] =
        useState(true);


    /* Chiusura della sessione */
    const logout = useCallback(() => {

        sessionStorage.removeItem(CHIAVE_TOKEN);

        setToken(null);
        setUtente(null);
        setInCaricamento(false);

    }, []);


    /* Ripristino della sessione */
    useEffect(() => {

        if (!token) {
            return;
        }

        const controller = new AbortController();
        async function verificaSessione() {

            try {

                const datiUtente = await recuperaUtente(
                    token,
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setUtente(datiUtente);
                }

            } catch (errore) {

                if (errore.name !== "AbortError") {
                    logout();
                }

            } finally {

                if (!controller.signal.aborted) {
                    setInCaricamento(false);
                }

            }
        }

        verificaSessione();

        return () => controller.abort();

    }, [token, logout]);


    /* Gestione della scadenza del token */
    useEffect(() => {

        if (!token) {
            return;
        }

        const scadenza = scadenzaToken(token);
        const tempoRimanente = scadenza
            ? Math.max(0, scadenza - Date.now())
            : 0;

        const timer = setTimeout(
            logout,
            tempoRimanente
        );

        function verificaScadenza() {
            if (!scadenza || Date.now() >= scadenza) {
                logout();
            }
        }

        window.addEventListener(
            "focus",
            verificaScadenza
        );

        return () => {
            clearTimeout(timer);

            window.removeEventListener(
                "focus",
                verificaScadenza
            );
        };

    }, [token, logout]);


    /* Accesso alla piattaforma */
    async function login(email, password) {

        const risposta = await loginAPI(
            email,
            password
        );

        const nuovoToken = risposta.access_token;
        const datiUtente = await recuperaUtente(
            nuovoToken
        );

        sessionStorage.setItem(
            CHIAVE_TOKEN,
            nuovoToken
        );

        setToken(nuovoToken);
        setUtente(datiUtente);
        setInCaricamento(false);

        return datiUtente;
    }


    /* Informazioni condivise */
    const valore = {
        utente,
        token,
        autenticato: Boolean(utente && token),
        inCaricamento: Boolean(token && inCaricamento),
        login,
        logout,
    };


    /* Provider del contesto di autenticazione */
    return (
        <ContestoAutenticazione.Provider value={valore}>
            {children}
        </ContestoAutenticazione.Provider>
    );
}

export default Autenticazione;
