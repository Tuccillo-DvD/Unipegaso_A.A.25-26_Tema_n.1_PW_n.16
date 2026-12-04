from datetime import datetime, timedelta, timezone
from typing import Optional

import jwt
from passlib.context import CryptContext
from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from config import settings
from modelli import Utente, Paziente
from schemi.autenticazione import RegistrazioneCreate

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Hash fittizio  serve a impiegare lo stesso tempo anche quando l'email non esiste
_HASH_FITTIZIO = pwd_context.hash("password-fittizia")


def verifica_password(password_in_chiaro: str, password_hash: str) -> bool:
    """Confronta una password con il suo hash bcrypt"""
    return pwd_context.verify(password_in_chiaro, password_hash)


def autentica_utente(db: Session, email: str, password: str) -> Optional[Utente]:
    """Restituisce l'utente se le credenziali sono valide e l'account è attivo"""
    utente = db.scalars(select(Utente).where(Utente.email == email)).first()
    if utente is None:
        verifica_password(password, _HASH_FITTIZIO)
        return None
    if not verifica_password(password, utente.password_hash):
        return None
    if not utente.attivo:
        return None
    return utente


def crea_token_accesso(utente: Utente) -> str:
    """Crea un token JWT firmato, con id, ruolo e scadenza"""
    scadenza = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    contenuto = {
        "sub": str(utente.id_utente),
        "ruolo": utente.ruolo,
        "exp": scadenza,
    }
    return jwt.encode(
        contenuto,
        settings.SECRET_KEY.get_secret_value(),
        algorithm=settings.JWT_ALGORITHM,
    )


class RegistrazioneDuplicata(Exception):
    pass


class ErroreRegistrazione(Exception):
    pass


def registra_paziente(
    db: Session,
    dati: RegistrazioneCreate,
) -> Utente:
    """Crea un nuovo account con ruolo PAZIENTE"""

    # Controllo dell'unicità dell'email
    email_esistente = db.scalars(
        select(Utente).where(
            func.lower(Utente.email) == dati.email
        )
    ).first()

    if email_esistente is not None:
        raise RegistrazioneDuplicata(
            "Email già registrata"
        )

    # Controllo dell'unicità del codice fiscale
    codice_fiscale_esistente = db.scalars(
        select(Paziente).where(
            func.upper(Paziente.codice_fiscale)
            == dati.codice_fiscale
        )
    ).first()

    if codice_fiscale_esistente is not None:
        raise RegistrazioneDuplicata(
            "Codice fiscale già registrato"
        )

    # Generazione dell'hash della password
    password_hash = pwd_context.hash(dati.password)

    try:

        utente = Utente(
            nome=dati.nome,
            cognome=dati.cognome,
            email=dati.email,
            password_hash=password_hash,
            ruolo="PAZIENTE",
            telefono=dati.telefono,
            data_creazione=datetime.now(),
            attivo=True,
        )

        db.add(utente)
        db.flush()

        paziente = Paziente(
            id_paziente=utente.id_utente,
            codice_fiscale=dati.codice_fiscale,
            data_nascita=dati.data_nascita,
            indirizzo=dati.indirizzo,
        )

        db.add(paziente)

        db.commit()

    except IntegrityError as errore:
        db.rollback()

        if getattr(errore.orig, "pgcode", None) == "23505":
            raise RegistrazioneDuplicata(
                "Email o codice fiscale già registrati"
            ) from errore

        raise ErroreRegistrazione(
            "Impossibile completare la registrazione"
        ) from errore

    db.refresh(utente)

    return utente
