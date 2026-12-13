import { richiestaAPI } from "./api";

/* Recupero dei turni del medico */
export async function recuperaTurni(
    token,
    idMedico,
    dal,
    signal
) {

    const parametri = new URLSearchParams();
    parametri.set(
        "id_medico",
        String(idMedico)
    );
    if (dal) {

        parametri.set("dal", dal);
    }
    return richiestaAPI(
        `/turni?${parametri.toString()}`,
        {
            token,
            signal,
        }
    );
}