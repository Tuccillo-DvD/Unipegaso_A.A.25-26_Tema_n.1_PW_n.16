import { richiestaAPI } from "./api";

/* Recupero delle prenotazioni */
export async function recuperaMiePrenotazioni(
    token,
    signal
) {

    return richiestaAPI("/prenotazioni/mie", {

        token,
        signal,

    });
}


/* Recupero degli orari disponibili */
export async function recuperaDisponibilita(
    token,
    idEsame,
    dataAppuntamento,
    idPaziente = null,
    signal
) {

    const parametri = new URLSearchParams({

        id_esame: String(idEsame),
        data_appuntamento: dataAppuntamento,
    });

    if (idPaziente !== null) {

        parametri.set(
            "id_paziente",
            String(idPaziente)
        );
    }

    return richiestaAPI(
        `/prenotazioni/disponibilita?${parametri}`,
        {
            token,
            signal,
        }
    );
}


/* Creazione di una prenotazione */
export async function creaPrenotazione(
    token,
    dati
) {

    return richiestaAPI("/prenotazioni", {

        metodo: "POST",
        corpo: dati,
        token,

    });
}


/* Annullamento di una prenotazione */
export async function annullaPrenotazione(
    token,
    idPrenotazione
) {

    return richiestaAPI(
        `/prenotazioni/${idPrenotazione}/annulla`,
        {

            metodo: "POST",
            token,
        }
    );
}


/* Recupero delle prenotazioni */
export async function recuperaPrenotazioni(
    token,
    filtri = {},
    signal
) {

    const parametri = new URLSearchParams();
    const filtriConsentiti = [

        "data_appuntamento",
        "id_paziente",
        "id_medico",
        "id_esame",
        "stato",
    ];
    for (const nome of filtriConsentiti) {

        const valore = filtri[nome];
        if (

            valore !== undefined &&
            valore !== null &&
            valore !== ""
        ) {

            parametri.set(
                nome,
                String(valore)
            );
        }
    }
    const query = parametri.toString();
    return richiestaAPI(

        query
            ? `/prenotazioni?${query}`
            : "/prenotazioni",
        {
            token,
            signal,
        }
    );
}
