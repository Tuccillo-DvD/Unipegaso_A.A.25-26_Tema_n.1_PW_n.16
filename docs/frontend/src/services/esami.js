import { richiestaAPI } from "./api";

/* Recupero degli esami */
export async function recuperaEsami(signal) {

    return richiestaAPI("/esami", {
        signal,
    });
}