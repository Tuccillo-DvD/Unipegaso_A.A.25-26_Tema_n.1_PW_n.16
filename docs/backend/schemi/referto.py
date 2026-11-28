from datetime import datetime

from pydantic import BaseModel, ConfigDict


class RefertoRead(BaseModel):
    id_referto: int
    id_prenotazione: int
    nome_file: str
    data_caricamento: datetime

    model_config = ConfigDict(from_attributes=True)