/* Download di un documento PDF */
export async function scaricaPDF(
    blob,
    nomeFile
) {

    if (
        !(blob instanceof Blob) ||
        blob.size === 0
    ) {

        throw new Error(
            "Il documento ricevuto non è valido."
        );
    }


    /* Verifica della firma del PDF */
    const firma = await blob
        .slice(0, 5)
        .text();


    if (firma !== "%PDF-") {

        throw new Error(
            "Il documento ricevuto non è un PDF valido."
        );
    }


    /* Creazione di un URL temporaneo */
    const url = URL.createObjectURL(blob);

    /* Creazione del collegamento */
    const collegamento =
        document.createElement("a");
    collegamento.href = url;
    collegamento.download = nomeFile;


    /* Avvio del download */
    try {

        document.body.appendChild(collegamento);
        collegamento.click();
    } finally {

        collegamento.remove();
        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 1000);
    }
}