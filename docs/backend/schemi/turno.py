from datetime import date, time

from pydantic import BaseModel, ConfigDict, model_validator


class TurnoCreate(BaseModel):
    id_medico: int
    data_turno: date
    ora_inizio: time
    ora_fine: time

    @model_validator(mode="after")
    def controlla_orari(self):
        if self.ora_inizio.tzinfo is not None or self.ora_fine.tzinfo is not None:
            raise ValueError(
                "Indicare gli orari senza fuso orario, per esempio 09:00:00"
            )
        if self.ora_fine <= self.ora_inizio:
            raise ValueError(
                "L'ora di fine deve essere successiva a quella di inizio"
            )
        return self


class TurnoRead(BaseModel):
    id_turno: int
    id_medico: int
    data_turno: date
    ora_inizio: time
    ora_fine: time

    model_config = ConfigDict(from_attributes=True)