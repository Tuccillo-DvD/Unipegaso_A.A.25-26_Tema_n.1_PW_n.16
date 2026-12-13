from datetime import date, datetime, time
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict

# Gli stessi valori ammessi dal vincolo CHECK del database
Ruolo = Literal["PAZIENTE", "MEDICO", "SEGRETERIA", "ADMIN"]


class UtenteRead(BaseModel):
    id_utente: int
    nome: str
    cognome: str
    email: str
    ruolo: Ruolo
    telefono: Optional[str] = None
    data_creazione: datetime
    attivo: bool

    model_config = ConfigDict(from_attributes=True)

class ProfiloRead(UtenteRead):
    codice_fiscale: Optional[str] = None
    data_nascita: Optional[date] = None
    indirizzo: Optional[str] = None

class PazienteRead(BaseModel):
    id_paziente: int
    nome: str
    cognome: str
    email: str
    telefono: Optional[str] = None
    codice_fiscale: str
    data_nascita: date
    indirizzo: Optional[str] = None
    attivo: bool

    model_config = ConfigDict(from_attributes=True)


class PazienteMedicoRead(BaseModel):
    id_paziente: int
    nome: str
    cognome: str
    data_nascita: date

    model_config = ConfigDict(from_attributes=True)


class PrenotazioneMedicoRead(BaseModel):
    id_prenotazione: int
    id_esame: int
    nome_esame: str
    data_appuntamento: date
    ora_inizio: time
    ora_fine: time
    stato: str


class PazienteMedicoDettaglioRead(PazienteMedicoRead):
    prenotazioni_attive: list[PrenotazioneMedicoRead]
    prenotazioni_passate: list[PrenotazioneMedicoRead]

