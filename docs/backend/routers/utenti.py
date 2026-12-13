from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from dipendenze import get_utente_corrente, richiedi_ruoli
from modelli import Utente
from schemi.utente import UtenteRead, PazienteRead, ProfiloRead, PazienteMedicoRead, PazienteMedicoDettaglioRead
from services import utente as utente_service

router = APIRouter(prefix="/utenti", tags=["Utenti"])


@router.get("/me", response_model=ProfiloRead)
def profilo_corrente(utente: Utente = Depends(get_utente_corrente)):
    """Restituisce il profilo personale dell'utente autenticato"""
    profilo = UtenteRead.model_validate(
        utente
    ).model_dump()
    if utente.ruolo == "PAZIENTE":
        paziente = utente.paziente
        if paziente is not None:
            profilo.update({

                "codice_fiscale": paziente.codice_fiscale,
                "data_nascita": paziente.data_nascita,
                "indirizzo": paziente.indirizzo,
            })
    return ProfiloRead(**profilo)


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
