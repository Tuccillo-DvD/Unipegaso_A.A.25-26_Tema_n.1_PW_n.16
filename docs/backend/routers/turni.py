from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from dipendenze import get_utente_corrente, richiedi_ruoli
from routers.prenotazioni import _errore_http
from schemi.turno import TurnoCreate, TurnoRead
from services import turno as turno_service
from services.prenotazione import ErroreServizio
from modelli import Utente

router = APIRouter(prefix="/turni", tags=["Turni"])


@router.get(
    "",
    response_model=list[TurnoRead],
)
def elenco_turni(
    id_medico: Optional[int] = None,
    dal: Optional[date] = None,
    db: Session = Depends(get_db),
    utente: Utente = Depends(get_utente_corrente),
):
    """Consultazione dei turni dei medici"""
    if utente.ruolo == "MEDICO":
        if (

            id_medico is not None
            and id_medico != utente.id_utente
        ):
            raise HTTPException(
                status_code=403,
                detail="Non puoi consultare i turni di altri medici"
            )
        id_medico = utente.id_utente
    return turno_service.elenco_turni(
        db,
        id_medico,
        dal
    )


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