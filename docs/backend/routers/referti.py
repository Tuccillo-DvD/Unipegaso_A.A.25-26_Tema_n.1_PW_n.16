from fastapi import APIRouter, Depends, File, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from config import settings
from database import get_db
from dipendenze import richiedi_ruoli
from modelli import Utente
from routers.prenotazioni import _errore_http
from schemi.referto import RefertoRead
from services import referto as referto_service
from services.prenotazione import ErroreServizio

router = APIRouter(prefix="/prenotazioni", tags=["Referti"])


@router.post(
    "/{id_prenotazione}/referto",
    response_model=RefertoRead,
    status_code=status.HTTP_201_CREATED,
)
def carica_referto(
    id_prenotazione: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    utente: Utente = Depends(richiedi_ruoli("MEDICO")),
):
    """Carica il referto PDF di una prenotazione (solo il medico della prenotazione)"""
    limite = settings.REFERTI_MAX_MB * 1024 * 1024
    # Legge al massimo limite + 1 byte
    contenuto = file.file.read(limite + 1)
    try:
        return referto_service.carica_referto(
            db, id_prenotazione, utente, file.filename or "", contenuto
        )
    except ErroreServizio as errore:
        raise _errore_http(errore)


@router.get(
    "/{id_prenotazione}/referto/info",
    response_model=RefertoRead,
)
def info_referto(
    id_prenotazione: int,
    db: Session = Depends(get_db),
    utente: Utente = Depends(richiedi_ruoli("PAZIENTE", "MEDICO")),
):
    """Dati del referto (senza il file), con le stesse regole di accesso"""
    try:
        return referto_service.get_referto_accessibile(db, id_prenotazione, utente)
    except ErroreServizio as errore:
        raise _errore_http(errore)


@router.get("/{id_prenotazione}/referto")
def scarica_referto(
    id_prenotazione: int,
    db: Session = Depends(get_db),
    utente: Utente = Depends(richiedi_ruoli("PAZIENTE", "MEDICO")),
):
    """Scarica il PDF del referto (paziente proprietario o medico della prenotazione)"""
    try:
        referto = referto_service.get_referto_accessibile(db, id_prenotazione, utente)
        percorso = referto_service.percorso_file(referto)
    except ErroreServizio as errore:
        raise _errore_http(errore)
    return FileResponse(
        percorso,
        media_type="application/pdf",
        filename=referto.nome_file,
        headers={
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )