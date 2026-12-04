from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from database import get_db
from schemi.autenticazione import Token, RegistrazioneCreate, RegistrazioneRead
from services import autenticazione as auth_service

router = APIRouter(prefix="/auth", tags=["Autenticazione"])


@router.post("/login", response_model=Token)
def login(
    form: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """Accesso con email (campo username) e password"""
    utente = auth_service.autentica_utente(db, form.username, form.password)
    if utente is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenziali non valide",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return Token(access_token=auth_service.crea_token_accesso(utente))


@router.post(
    "/registrazione",
    response_model=RegistrazioneRead,
    status_code=status.HTTP_201_CREATED,
)
def registrazione(
    dati: RegistrazioneCreate,
    db: Session = Depends(get_db),
):
    """Registrazione di un nuovo paziente"""

    try:
        utente = auth_service.registra_paziente(
            db, dati
        )

    except auth_service.RegistrazioneDuplicata as errore:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(errore),
        )

    except auth_service.ErroreRegistrazione as errore:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(errore),
        )

    return RegistrazioneRead(
        id_utente=utente.id_utente,
        nome=utente.nome,
        cognome=utente.cognome,
        email=utente.email,
        ruolo=utente.ruolo,
        messaggio="Registrazione completata con successo",
    )
