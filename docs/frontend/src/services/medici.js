import { richiestaAPI } from "./api";

/* Recupero dell'elenco dei medici */
export async function recuperaMedici(signal) {

    return richiestaAPI("/medici", {

        signal,

    });
}
