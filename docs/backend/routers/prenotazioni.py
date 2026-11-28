from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from dipendenze import richiedi_ruoli
from modelli import Utente
from schemi.prenotazione import PrenotazioneCreate, PrenotazioneRead
from services import prenotazione as prenotazione_service
from services.prenotazione import (
    Conflitto,
    ErroreServizio,
    NonPermesso,
    NonTrovato,
    RegolaViolata,
)

router = APIRouter(prefix="/prenotazioni", tags=["Prenotazioni"])

CODICI_HTTP = {
    NonTrovato: status.HTTP_404_NOT_FOUND,
    NonPermesso: status.HTTP_403_FORBIDDEN,
    RegolaViolata: status.HTTP_400_BAD_REQUEST,
    Conflitto: status.HTTP_409_CONFLICT,
}


def _errore_http(errore: ErroreServizio) -> HTTPException:
    codice = CODICI_HTTP.get(type(errore), status.HTTP_400_BAD_REQUEST)
    return HTTPException(status_code=codice, detail=str(errore))


@router.post(
    "", response_model=PrenotazioneRead, status_code=status.HTTP_201_CREATED
)
def crea_prenotazione(
    dati: PrenotazioneCreate,
    db: Session = Depends(get_db),
    utente: Utente = Depends(richiedi_ruoli("PAZIENTE", "SEGRETERIA")),
):
    """Crea una prenotazione (paziente per sé, segreteria per un paziente)."""
    try:
        return prenotazione_service.crea_prenotazione(db, dati, utente)
    except ErroreServizio as errore:
        raise _errore_http(errore)


@router.get("/mie", response_model=list[PrenotazioneRead])
def mie_prenotazioni(
    db: Session = Depends(get_db),
    utente: Utente = Depends(richiedi_ruoli("PAZIENTE", "MEDICO")),
):
    """Le prenotazioni dell'utente che ha effettuato l'accesso"""
    try:
        return prenotazione_service.elenco_mie_prenotazioni(db, utente)
    except ErroreServizio as errore:
        raise _errore_http(errore)

@router.post("/{id_prenotazione}/annulla", response_model=PrenotazioneRead)
def annulla_prenotazione(
    id_prenotazione: int,
    db: Session = Depends(get_db),
    utente: Utente = Depends(richiedi_ruoli("PAZIENTE", "SEGRETERIA")),
):
    """Annulla una prenotazione confermata e futura"""
    try:
        return prenotazione_service.annulla_prenotazione(db, id_prenotazione, utente)
    except ErroreServizio as errore:
        raise _errore_http(errore)