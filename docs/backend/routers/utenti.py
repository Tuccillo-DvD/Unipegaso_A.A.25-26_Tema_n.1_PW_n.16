from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from dipendenze import get_utente_corrente, richiedi_ruoli
from modelli import Utente
from schemi.utente import UtenteRead, PazienteRead, PazienteMedicoRead, PazienteMedicoDettaglioRead
from services import utente as utente_service

router = APIRouter(prefix="/utenti", tags=["Utenti"])


@router.get("/me", response_model=UtenteRead)
def profilo_corrente(utente: Utente = Depends(get_utente_corrente)):
    """Dati dell'utente che ha effettuato l'accesso (qualsiasi ruolo)"""
    return utente


@router.get(
    "",
    response_model=list[UtenteRead],
    dependencies=[Depends(richiedi_ruoli("ADMIN"))],
)
def elenco_utenti(db: Session = Depends(get_db)):
    """Elenco di tutti gli utenti (solo ADMIN)"""
    return utente_service.elenco_utenti(db)


@router.get(
    "/pazienti",
    response_model=list[PazienteRead],
    dependencies=[Depends(richiedi_ruoli("SEGRETERIA"))],
)
def elenco_pazienti(db: Session = Depends(get_db)):
    """Elenco dei pazienti consultabile dalla segreteria"""
    return utente_service.elenco_pazienti(db)


@router.get(
    "/miei-pazienti",
    response_model=list[PazienteMedicoRead],
)
def miei_pazienti(
    db: Session = Depends(get_db),
    utente: Utente = Depends(
        richiedi_ruoli("MEDICO")
    ),
):
    """Elenco dei pazienti associati al medico"""

    return utente_service.elenco_pazienti_medico(
        db,
        utente.id_utente,
    )

@router.get(
    "/miei-pazienti/{id_paziente}",
    response_model=PazienteMedicoDettaglioRead,
)
def dettaglio_mio_paziente(
    id_paziente: int,
    db: Session = Depends(get_db),
    utente: Utente = Depends(
        richiedi_ruoli("MEDICO")
    ),
):
    """Dati e prenotazioni di un paziente associato al medico"""

    paziente = utente_service.dettaglio_paziente_medico(
        db,
        utente.id_utente,
        id_paziente,
    )

    if paziente is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paziente non trovato",
        )

    return paziente
