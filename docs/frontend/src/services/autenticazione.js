import { richiestaAPI } from "./api";


/* Autenticazione dell'utente */
export async function login(email, password) {

    const corpo = new URLSearchParams();
    corpo.set("username", email);
    corpo.set("password", password);
    return richiestaAPI("/auth/login", {
        metodo: "POST",
        corpo,
    });
}


/* Recupero dell'utente autenticato */
export async function recuperaUtente(token, signal) {
    return richiestaAPI("/utenti/me", {
        token,
        signal,
    });
}


/* Registrazione di un nuovo paziente */
export async function registraPaziente(dati) {
    return richiestaAPI("/auth/registrazione", {
        metodo: "POST",
        corpo: dati,
    });
}
