function Pulsante({
    children,
    variante = "primary",
    tipo = "button",
    intero = false,
    disabilitato = false,
    onClick,
    className = "",
    ...props
}) {
    const classi = [
        "btn",
        `btn-${variante}`,
        intero ? "btn-block" : "",
        className,
    ].filter(Boolean).join(" ");

    return (
        <button
            {...props}
            type={tipo}
            className={classi}
            disabled={disabilitato}
            onClick={onClick}
        >
            {children}
        </button>
    );
}

export default Pulsante;
