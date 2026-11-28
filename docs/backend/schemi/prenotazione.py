from datetime import date, datetime, time
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator


class PrenotazioneCreate(BaseModel):
    id_medico: int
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