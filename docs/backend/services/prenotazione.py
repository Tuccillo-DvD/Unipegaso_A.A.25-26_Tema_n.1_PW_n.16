from datetime import datetime, timedelta

from sqlalchemy import select, func
from sqlalchemy.orm import Session

from modelli import Esame, Medico, Paziente, Prenotazione, Turno, Utente
from modelli.associazioni import medico_esame
from schemi.prenotazione import PrenotazioneCreate


class ErroreServizio(Exception):
    """Base degli errori di regola, il router li traduce in codici HTTP"""


class NonTrovato(ErroreServizio):
    pass


class NonPermesso(ErroreServizio):
    pass


class RegolaViolata(ErroreServizio):
    pass


class Conflitto(ErroreServizio):
    pass


def _determina_paziente(dati: PrenotazioneCreate, utente: Utente) -> int:
    """Un paziente prenota solo per sé, la segreteria indica il paziente"""
    if utente.ruolo == "PAZIENTE":
        if dati.id_paziente is not None and dati.id_paziente != utente.id_utente:
            raise NonPermesso("Un paziente può prenotare solo per se stesso")
        return utente.id_utente
    if dati.id_paziente is None:
        raise RegolaViolata("Indicare il paziente per cui si prenota")
    return dati.id_paziente


def crea_prenotazione(
    db: Session, dati: PrenotazioneCreate, utente: Utente
) -> Prenotazione:
    id_paziente = _determina_paziente(dati, utente)
    if db.get(Paziente, id_paziente) is None:
        raise NonTrovato("Paziente non trovato")

    esame = db.get(Esame, dati.id_esame)
    if esame is None or not esame.attivo:
        raise NonTrovato("Esame non trovato o non attivo")

    # Blocca la riga del medico fino al commit, le prenotazioni dello stesso
    # medico vengono elaborate una alla volta, evitando sovrapposizioni simultanee
    medico = db.get(Medico, dati.id_medico, with_for_update=True)
    if medico is None or not medico.utente.attivo:
        raise NonTrovato("Medico non trovato")

    esegue = db.execute(
        select(medico_esame.c.id_esame).where(
            medico_esame.c.id_medico == dati.id_medico,
            medico_esame.c.id_esame == dati.id_esame,
        )
    ).first()
    if esegue is None:
        raise RegolaViolata("Il medico selezionato non esegue questo esame")

    inizio = datetime.combine(dati.data_appuntamento, dati.ora_inizio)
    fine = inizio + timedelta(minutes=esame.durata_minuti)
    if inizio <= datetime.now():
        raise RegolaViolata("La prenotazione deve essere nel futuro")
    if fine.date() != inizio.date():
        raise RegolaViolata("L'esame non può terminare dopo la mezzanotte")
    ora_fine = fine.time()

    turno = db.scalars(
        select(Turno).where(
            Turno.id_medico == dati.id_medico,
            Turno.data_turno == dati.data_appuntamento,
            Turno.ora_inizio <= dati.ora_inizio,
            Turno.ora_fine >= ora_fine,
        )
    ).first()
    if turno is None:
        raise RegolaViolata("Il medico non è in turno nell'orario richiesto")

    sovrapposta = db.scalars(
        select(Prenotazione).where(
            Prenotazione.id_medico == dati.id_medico,
            Prenotazione.data_appuntamento == dati.data_appuntamento,
            Prenotazione.stato != "ANNULLATA",
            Prenotazione.ora_inizio < ora_fine,
            Prenotazione.ora_fine > dati.ora_inizio,
        )
    ).first()
    if sovrapposta is not None:
        raise Conflitto("Il medico ha già una prenotazione in quell'orario")

    prenotazione = Prenotazione(
        id_paziente=id_paziente,
        id_medico=dati.id_medico,
        id_esame=dati.id_esame,
        id_creatore=utente.id_utente,
        data_appuntamento=dati.data_appuntamento,
        ora_inizio=dati.ora_inizio,
        ora_fine=ora_fine,
    )
    db.add(prenotazione)
    db.commit()
    db.refresh(prenotazione)
    return prenotazione


def elenco_mie_prenotazioni(db: Session, utente: Utente) -> list[Prenotazione]:
    """Le prenotazioni dell'utente, come paziente o come medico"""
    query = select(Prenotazione).order_by(
        Prenotazione.data_appuntamento.desc(), Prenotazione.ora_inizio.desc()
    )
    if utente.ruolo == "PAZIENTE":
        query = query.where(Prenotazione.id_paziente == utente.id_utente)
    elif utente.ruolo == "MEDICO":
        query = query.where(Prenotazione.id_medico == utente.id_utente)
    else:
        raise NonPermesso("Questo ruolo non ha prenotazioni personali")
    return list(db.scalars(query).all())

def annulla_prenotazione(
    db: Session, id_prenotazione: int, utente: Utente
) -> Prenotazione:
    """Annulla una prenotazione confermata e non ancora iniziata"""
    prenotazione = db.get(Prenotazione, id_prenotazione, with_for_update=True)

    # Per un paziente, la prenotazione di un altro risulta inesistente
    if prenotazione is None or (
        utente.ruolo == "PAZIENTE" and prenotazione.id_paziente != utente.id_utente
    ):
        raise NonTrovato("Prenotazione non trovata")

    if prenotazione.stato != "CONFERMATA":
        raise Conflitto(
            f"La prenotazione non è annullabile (stato attuale: {prenotazione.stato})"
        )

    inizio = datetime.combine(prenotazione.data_appuntamento, prenotazione.ora_inizio)
    if inizio <= datetime.now():
        raise RegolaViolata(
            "Non si può annullare una prenotazione già iniziata o passata"
        )

    # Il vincolo del database richiede che stato e data cambino insieme
    prenotazione.stato = "ANNULLATA"
    prenotazione.data_annullamento = func.now()
    db.commit()
    db.refresh(prenotazione)
    return prenotazione