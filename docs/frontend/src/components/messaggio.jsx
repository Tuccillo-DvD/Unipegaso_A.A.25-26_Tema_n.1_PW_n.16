import {
    CircleCheck,
    CircleAlert,
    TriangleAlert,
    Info,
    X,
} from "lucide-react";

function Messaggio({
    tipo = "info",
    children,
    onChiudi,
}) {
    const icone = {
        success: CircleCheck,
        danger: CircleAlert,
        warning: TriangleAlert,
        info: Info,
    };

    const Icona = icone[tipo] || Info;

    return (
        <div
            className={`alert alert-${tipo} messaggio`}
            role={tipo === "danger" ? "alert" : "status"}
        >
            <Icona size={20} aria-hidden="true" />

            <div className="messaggio-contenuto">
                {children}
            </div>

            {onChiudi && (
                <button
                    type="button"
                    className="messaggio-chiudi"
                    aria-label="Chiudi messaggio"
                    onClick={onChiudi}
                >
                    <X size={18} />
                </button>
            )}
        </div>
    );
}

export default Messaggio;
