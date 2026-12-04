from datetime import date, datetime, time
from typing import Optional

from pydantic import BaseModel, ConfigDict


class PrenotazioneCreate(BaseModel):
    id_esame: int
    data_appuntamento: date
    ora_inizio: time
    id_paziente: Optional[int] = None  # richiesto solo alla segreteria


class PrenotazioneRead(BaseModel):
    id_prenotazione: int
    id_paziente: int
    id_medico: int
    id_esame: int
    data_appuntamento: date
    ora_inizio: time
    ora_fine: time
    stato: str
    data_creazione: datetime
    data_annullamento: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class FasciaOraria(BaseModel):
    ora_inizio: time
    ora_fine: time


class DisponibilitaRead(BaseModel):
    id_esame: int
    data_appuntamento: date
    durata_minuti: int
    orari_disponibili: list[FasciaOraria]


class PrenotazioneDettaglioRead(PrenotazioneRead):
    nome_paziente: str
    cognome_paziente: str
    nome_medico: str
    cognome_medico: str
    nome_esame: str

