/* Formattazione delle date */
export function formattaData(data) {

    if (!data) {
        return "Non disponibile";
    }

    const [anno, mese, giorno] =
        data.slice(0, 10).split("-");
    return `${giorno}/${mese}/${anno}`;
}


/* Formattazione degli orari */
export function formattaOra(ora) {

    if (!ora) {
        return "Non disponibile";
    }

    return ora.slice(0, 5);
}


/* Formattazione dei prezzi */
export function formattaPrezzo(prezzo) {

    return new Intl.NumberFormat("it-IT", {

        style: "currency",
        currency: "EUR",

    }).format(Number(prezzo));
}


/* Conversione di data e ora in un oggetto Date */
export function dataOraAppuntamento(data, ora) {

    if (!data || !ora) {
        return null;
    }

    const appuntamento = new Date(
        `${data.slice(0, 10)}T${ora}`
    );

    return Number.isNaN(appuntamento.getTime())
        ? null
        : appuntamento;
}


/* Recupero della data odierna in formato ISO */
export function dataOdierna() {

    const oggi = new Date();
    const anno = oggi.getFullYear();
    const mese = String(
        oggi.getMonth() + 1
    ).padStart(2, "0");
    const giorno = String(
        oggi.getDate()
    ).padStart(2, "0");

    return `${anno}-${mese}-${giorno}`;
}



/* Calcolo delle ore mancanti all'appuntamento */
export function oreMancanti(
    data,
    ora
) {

    const appuntamento =
        dataOraAppuntamento(data, ora);
    if (!appuntamento) {

        return null;

    }

    return (
        appuntamento.getTime() -
        Date.now()
    ) / (1000 * 60 * 60);
}


/* Verifica della possibilità di annullamento */
export function puoAnnullarePrenotazione(
    prenotazione
) {

    if (
        prenotazione.stato !== "CONFERMATA"
    ) {

        return false;

    }

    const ore = oreMancanti(

        prenotazione.data_appuntamento,
        prenotazione.ora_inizio

    );

    return ore !== null && ore >= 48;
}