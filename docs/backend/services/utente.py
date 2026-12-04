from sqlalchemy import select
from sqlalchemy.orm import Session
from datetime import datetime
from modelli import Utente, Paziente, Prenotazione, Esame
from schemi.utente import PazienteRead, PazienteMedicoRead, PazienteMedicoDettaglioRead, PrenotazioneMedicoRead


def elenco_utenti(db: Session) -> list[Utente]:
    """Restituisce tutti gli utenti in ordine di cognome e nome"""
    query = select(Utente).order_by(
        Utente.cognome, Utente.nome
    )
    return list(db.scalars(query).all())


def elenco_pazienti(db: Session) -> list[PazienteRead]:
    """Restituisce i dati anagrafici e amministrativi dei pazienti"""

    query = (
        select(
            Paziente.id_paziente,
            Utente.nome,
            Utente.cognome,
            Utente.email,
            Utente.telefono,
            Paziente.codice_fiscale,
            Paziente.data_nascita,
            Paziente.indirizzo,
            Utente.attivo,
        )
        .join(
            Utente,
            Utente.id_utente == Paziente.id_paziente,
        )
        .where(Utente.ruolo == "PAZIENTE")
        .order_by(
            Utente.cognome,
            Utente.nome,
            Paziente.id_paziente,
        )
    )

    risultati = db.execute(query).mappings().all()

    return [
        PazienteRead(**riga)
        for riga in risultati
    ]


def elenco_pazienti_medico(
    db: Session,
    id_medico: int,
) -> list[PazienteMedicoRead]:
    """Restituisce esclusivamente i pazienti associati al medico"""

    query = (
        select(
            Paziente.id_paziente,
            Utente.nome,
            Utente.cognome,
            Paziente.data_nascita,
        )
        .join(
            Utente,
            Utente.id_utente == Paziente.id_paziente,
        )
        .join(
            Prenotazione,
            Prenotazione.id_paziente == Paziente.id_paziente,
        )
        .where(
            Prenotazione.id_medico == id_medico,
            Prenotazione.stato != "ANNULLATA",
        )
        .distinct()
        .order_by(
            Utente.cognome,
            Utente.nome,
            Paziente.id_paziente,
        )
    )

    risultati = db.execute(query).mappings().all()

    return [
        PazienteMedicoRead(**riga)
        for riga in risultati
    ]


def dettaglio_paziente_medico(
    db: Session,
    id_medico: int,
    id_paziente: int,
) -> PazienteMedicoDettaglioRead | None:
    """Restituisce i dati del paziente e le prenotazioni con il medico"""

    # Verifica dell'associazione tra medico e paziente
    associazione = (
        select(Prenotazione.id_prenotazione)
        .where(
            Prenotazione.id_medico == id_medico,
            Prenotazione.id_paziente == id_paziente,
            Prenotazione.stato != "ANNULLATA",
        )
        .exists()
    )

    # Recupero dei dati anagrafici autorizzati
    query_paziente = (
        select(
            Paziente.id_paziente,
            Utente.nome,
            Utente.cognome,
            Paziente.data_nascita,
        )
        .join(
            Utente,
            Utente.id_utente == Paziente.id_paziente,
        )
        .where(
            Paziente.id_paziente == id_paziente,
            associazione,
        )
    )

    paziente = db.execute(
        query_paziente
    ).mappings().first()

    if paziente is None:
        return None

    # Recupero delle prenotazioni associate al medico
    query_prenotazioni = (
        select(
            Prenotazione.id_prenotazione,
            Prenotazione.id_esame,
            Esame.nome.label("nome_esame"),
            Prenotazione.data_appuntamento,
            Prenotazione.ora_inizio,
            Prenotazione.ora_fine,
            Prenotazione.stato,
        )
        .join(
            Esame,
            Esame.id_esame == Prenotazione.id_esame,
        )
        .where(
            Prenotazione.id_paziente == id_paziente,
            Prenotazione.id_medico == id_medico,
            Prenotazione.stato != "ANNULLATA",
        )
        .order_by(
            Prenotazione.data_appuntamento,
            Prenotazione.ora_inizio,
        )
    )

    risultati = db.execute(
        query_prenotazioni
    ).mappings().all()

    prenotazioni_attive = []
    prenotazioni_passate = []

    adesso = datetime.now()

    # Classificazione delle prenotazioni
    for riga in risultati:

        prenotazione = PrenotazioneMedicoRead(**riga)

        fine = datetime.combine(
            prenotazione.data_appuntamento,
            prenotazione.ora_fine,
        )

        if (
            prenotazione.stato == "CONFERMATA"
            and fine > adesso
        ):
            prenotazioni_attive.append(prenotazione)
        else:
            prenotazioni_passate.append(prenotazione)

    # Ordinamento dello storico dalla più recente
    prenotazioni_passate.reverse()

    return PazienteMedicoDettaglioRead(
        **paziente,
        prenotazioni_attive=prenotazioni_attive,
        prenotazioni_passate=prenotazioni_passate,
    )
