const API_URL = (
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:8000"
).replace(/\/+$/, "");


/* Gestione degli errori HTTP */
export class ErroreAPI extends Error {
    constructor(messaggio, stato = null) {
        super(messaggio);

        this.name = "ErroreAPI";
        this.stato = stato;
    }
}


/* Gestione delle richieste HTTP */
export async function richiestaAPI(
    percorso,
    opzioni = {}
) {
    const {
        metodo = "GET",
        corpo = null,
        token = null,
        intestazioni = {},
        formatoRisposta = "json",
        signal,
    } = opzioni;

    const headers = new Headers(intestazioni);

    if (token) {
        headers.set(
            "Authorization",
            `Bearer ${token}`
        );
    }

    let body;

    // Gestione dei diversi formati della richiesta
    if (corpo instanceof FormData) {
        body = corpo;

    } else if (corpo instanceof URLSearchParams) {
        headers.set(
            "Content-Type",
            "application/x-www-form-urlencoded"
        );

        body = corpo.toString();

    } else if (corpo !== null) {
        headers.set(
            "Content-Type",
            "application/json"
        );

        body = JSON.stringify(corpo);
    }

    let risposta;

    try {
        risposta = await fetch(
            `${API_URL}${percorso}`,
            {
                method: metodo,
                headers,
                body,
                signal,
            }
        );

    } catch (errore) {
        if (errore.name === "AbortError") {
            throw errore;
        }

        throw new ErroreAPI(
            "Impossibile comunicare con il server. " +
            "Verificare la connessione."
        );
    }

    // Gestione degli errori restituiti dal backend
    if (!risposta.ok) {

        let messaggio =
            `Errore del server (${risposta.status})`;

        const dati = await risposta.json()
            .catch(() => null);

        if (typeof dati?.detail === "string") {
            messaggio = dati.detail;

        } else if (Array.isArray(dati?.detail)) {
            messaggio = dati.detail
                .map(errore => errore.msg)
                .filter(Boolean)
                .join("; ") || messaggio;
        }

        throw new ErroreAPI(
            messaggio,
            risposta.status
        );
    }

    // Risposta senza contenuto
    if (risposta.status === 204) {
        return null;
    }

    // Risposta binaria, ad esempio un referto PDF
    if (formatoRisposta === "blob") {
        return risposta.blob();
    }

    // Risposta testuale
    if (formatoRisposta === "text") {
        return risposta.text();
    }

    // Risposta JSON
    return risposta.json();
}
