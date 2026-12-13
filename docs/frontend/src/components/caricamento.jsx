import { LoaderCircle } from "lucide-react";

function Caricamento({
    messaggio = "Caricamento in corso..."
}) {
    return (
        <div
            className="caricamento"
            role="status"
            aria-live="polite"
        >
            <LoaderCircle
                size={36}
                className="caricamento-icona"
                aria-hidden="true"
            />

            <p>{messaggio}</p>
        </div>
    );
}

export default Caricamento;
