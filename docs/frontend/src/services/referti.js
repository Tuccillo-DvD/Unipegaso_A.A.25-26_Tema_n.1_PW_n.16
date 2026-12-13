import { richiestaAPI } from "./api";

/* Recupero delle informazioni del referto */
export async function recuperaInfoReferto(
    token,
    idPrenotazione,
    signal
) {

    return richiestaAPI(
        `/prenotazioni/${idPrenotazione}/referto/info`,
        {
            token,
            signal,
        }
    );
}


/* Download del documento PDF */
export async function scaricaReferto(
    token,
    idPrenotazione,
    signal
) {

    return richiestaAPI(
        `/prenotazioni/${idPrenotazione}/referto`,
        {
            token,
            signal,
            formatoRisposta: "blob",
        }
    );
}


/* Caricamento del documento PDF */
export async function caricaReferto(
    token,
    idPrenotazione,
    file
) {

    const dati = new FormData();
    dati.append("file", file);
    return richiestaAPI(
        `/prenotazioni/${idPrenotazione}/referto`,
        {
            metodo: "POST",
            token,
            corpo: dati,
        }
    );
}