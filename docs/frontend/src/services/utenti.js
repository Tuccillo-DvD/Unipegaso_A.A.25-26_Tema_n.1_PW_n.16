import { richiestaAPI } from "./api";

/* Recupero dei pazienti associati al medico */
export async function recuperaMieiPazienti(
    token,
    signal
) {

    return richiestaAPI(
        "/utenti/miei-pazienti",
        {
            token,
            signal,
        }
    );
}


/* Recupero dei dettagli di un paziente da medico */
export async function recuperaDettaglioPaziente(
    token,
    idPaziente,
    signal
) {

    return richiestaAPI(
        `/utenti/miei-pazienti/${idPaziente}`,
        {
            token,
            signal,
        }
    );
}


/* Recupero deli dettagli di pazienti da segreteria */
export async function recuperaPazienti(
    token,
    signal
) {

    return richiestaAPI(
        "/utenti/pazienti",
        {
            token,
            signal,
        }
    );
}


/* Recupero di tutti gli utenti da amministratore */
export async function recuperaUtenti(
    token,
    signal
) {
    return richiestaAPI(
        "/utenti",
        {
            token,
            signal,
        }
    );
}