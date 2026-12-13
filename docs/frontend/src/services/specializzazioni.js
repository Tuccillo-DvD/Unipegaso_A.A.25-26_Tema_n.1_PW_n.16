import { richiestaAPI } from "./api";

/* Recupero delle specializzazioni */
export async function recuperaSpecializzazioni(signal) {

    return richiestaAPI("/specializzazioni", {
        signal,
    });
}