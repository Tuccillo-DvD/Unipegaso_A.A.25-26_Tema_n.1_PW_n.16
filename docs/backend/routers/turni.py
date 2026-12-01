from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from database import get_db
from dipendenze import get_utente_corrente, richiedi_ruoli
from routers.prenotazioni import _errore_http
from schemi.turno import TurnoCreate, TurnoRead
from services import turno as turno_service
from services.prenotazione import ErroreServizio

router = APIRouter(prefix="/turni", tags=["Turni"])


@router.get(
    "",
    response_model=list[TurnoRead],
    dependencies=[Depends(get_utente_corrente)],
)
def elenco_turni(
    id_medico: Optional[int] = None,
    dal: Optional[date] = None,
    db: Session = Depends(get_db),
):
    """Turni dei medici dalla data indicata"""
    return turno_service.elenco_turni(db, id_medico, dal)


@router.post(
    "",
    response_model=TurnoRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(richiedi_ruoli("SEGRETERIA", "ADMIN"))],
)
def crea_turno(dati: TurnoCreate, db: Session = Depends(get_db)):
    """Crea un turno per un medico (solo segreteria e admin)"""
    try:
        return turno_service.crea_turno(db, dati)
    except ErroreServizio as errore:
        raise _errore_http(errore)