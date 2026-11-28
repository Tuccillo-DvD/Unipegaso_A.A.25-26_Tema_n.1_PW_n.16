import re
import uuid
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from config import settings
from modelli import Prenotazione, Referto, Utente
from services.prenotazione import Conflitto, NonTrovato, RegolaViolata


def _nome_sicuro(nome_originale: str) -> str:
    """Nome da mostrare, senza percorsi e con soli caratteri semplici"""
    nome = Path(nome_originale).name
    nome = re.sub(r"[^A-Za-z0-9._ -]", "_", nome)
    return nome[:240]


def carica_referto(
    db: Session,
    id_prenotazione: int,
    utente: Utente,
    nome_originale: str,
    contenuto: bytes,
) -> Referto:
    """Salva un referto PDF per una prenotazione del medico che lo carica"""
    prenotazione = db.get(Prenotazione, id_prenotazione, with_for_update=True)
    if prenotazione is None or prenotazione.id_medico != utente.id_utente:
        raise NonTrovato("Prenotazione non trovata")

    gia_presente = db.scalars(
        select(Referto).where(Referto.id_prenotazione == id_prenotazione)
    ).first()
    if gia_presente is not None:
        raise Conflitto("Esiste già un referto per questa prenotazione")

    if prenotazione.stato != "CONFERMATA":
        raise RegolaViolata(
            "Si può caricare un referto solo per una prenotazione confermata"
        )

    limite = settings.REFERTI_MAX_MB * 1024 * 1024
    if not nome_originale.lower().endswith(".pdf"):
        raise RegolaViolata("Il file deve avere estensione .pdf")
    if len(contenuto) > limite:
        raise RegolaViolata(
            f"Il file supera il limite di {settings.REFERTI_MAX_MB} MB"
        )
    if not contenuto.startswith(b"%PDF-"):
        raise RegolaViolata("Il contenuto non è un PDF valido")

    # Il nome sul disco è casuale, il nome del client non viene mai usato
    cartella = settings.REFERTI_DIR
    cartella.mkdir(parents=True, exist_ok=True)
    nome_su_disco = f"{uuid.uuid4().hex}.pdf"
    percorso = cartella / nome_su_disco
    percorso.write_bytes(contenuto)

    try:
        referto = Referto(
            id_prenotazione=id_prenotazione,
            id_medico_caricante=utente.id_utente,
            nome_file=_nome_sicuro(nome_originale),
            percorso_file=nome_su_disco,
        )
        prenotazione.stato = "COMPLETATA"
        db.add(referto)
        db.commit()
    except Exception:
        # Se il database fallisce, non deve restare un file orfano
        db.rollback()
        percorso.unlink(missing_ok=True)
        raise

    db.refresh(referto)
    return referto


def get_referto_accessibile(
    db: Session, id_prenotazione: int, utente: Utente
) -> Referto:
    """Restituisce il referto se l'utente ha il diritto di vederlo"""
    prenotazione = db.get(Prenotazione, id_prenotazione)
    if prenotazione is None:
        raise NonTrovato("Referto non trovato")
    if utente.ruolo == "PAZIENTE" and prenotazione.id_paziente != utente.id_utente:
        raise NonTrovato("Referto non trovato")
    if utente.ruolo == "MEDICO" and prenotazione.id_medico != utente.id_utente:
        raise NonTrovato("Referto non trovato")

    referto = db.scalars(
        select(Referto).where(Referto.id_prenotazione == id_prenotazione)
    ).first()
    if referto is None:
        raise NonTrovato("Referto non trovato")
    return referto


def percorso_file(referto: Referto) -> Path:
    """Percorso del file sul disco, solo se si trova dentro l'archivio"""
    base = settings.REFERTI_DIR.resolve()
    percorso = (base / referto.percorso_file).resolve()
    if base not in percorso.parents or not percorso.is_file():
        raise NonTrovato("Referto non trovato")
    return percorso