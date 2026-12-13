import { useContext } from "react";
import ContestoAutenticazione from "./contesto";


function useAutenticazione() {

    const contesto = useContext(
        ContestoAutenticazione
    );

    if (!contesto) {
        throw new Error(
            "useAutenticazione deve essere utilizzato " +
            "all'interno del provider Autenticazione"
        );
    }

    return contesto;
}

export default useAutenticazione;
