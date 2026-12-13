function StatoPrenotazione({ stato }) {
    const classi = {
        CONFERMATA: "badge-confirmed",
        COMPLETATA: "badge-completed",
        ANNULLATA: "badge-cancelled",
    };

    const etichette = {
        CONFERMATA: "Confermata",
        COMPLETATA: "Completata",
        ANNULLATA: "Annullata",
    };

    return (
        <span className={`badge ${classi[stato] || ""}`}>
            {etichette[stato] || stato || "Sconosciuto"}
        </span>
    );
}

export default StatoPrenotazione;
