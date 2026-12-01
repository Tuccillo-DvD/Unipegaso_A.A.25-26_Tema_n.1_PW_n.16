from datetime import date
from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from modelli import Medico, Turno
from schemi.turno import TurnoCreate
from services.prenotazione import Conflitto, NonTrovato, RegolaViolata


def crea_turno(db: Session, dati: TurnoCreate) -> Turno:
    """Crea un turno per un medico senza sovrapposizioni"""
    # Blocca la riga del medico, i turni dello stesso medico si creano uno alla volta
    medico = db.get(Medico, dati.id_medico, with_for_update=True)
    if medico is None or not medico.utente.attivo:
        raise NonTrovato("Medico non trovato")

    if dati.data_turno < date.today():
        raise RegolaViolata("Non si può creare un turno in una data passata")

    sovrapposto = db.scalars(
        select(Turno).where(
            Turno.id_medico == dati.id_medico,
            Turno.data_turno == dati.data_turno,
            Turno.ora_inizio < dati.ora_fine,
            Turno.ora_fine > dati.ora_inizio,
        )
    ).first()
    if sovrapposto is not None:
        raise Conflitto("Il medico ha già un turno che si sovrappone a questo orario")

    turno = Turno(
        id_medico=dati.id_medico,
        data_turno=dati.data_turno,
        ora_inizio=dati.ora_inizio,
        ora_fine=dati.ora_fine,
    )
    db.add(turno)
    db.commit()
    db.refresh(turno)
    return turno


def elenco_turni(
    db: Session, id_medico: Optional[int] = None, dal: Optional[date] = None
) -> list[Turno]:
    query = (
        select(Turno)
        .where(Turno.data_turno >= (dal or date.today()))
        .order_by(Turno.data_turno, Turno.ora_inizio, Turno.id_medico)
    )
    if id_medico is not None:
        query = query.where(Turno.id_medico == id_medico)
    return list(db.scalars(query).all())