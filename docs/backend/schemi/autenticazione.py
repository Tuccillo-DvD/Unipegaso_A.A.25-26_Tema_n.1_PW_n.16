from datetime import date
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class RegistrazioneCreate(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        hide_input_in_errors=True,
    )

    nome: str = Field(min_length=1, max_length=50)
    cognome: str = Field(min_length=1, max_length=50)
    email: str = Field(
        max_length=100,
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
    )

    password: str = Field(min_length=5, repr=False)
    conferma_password: str = Field(repr=False)

    codice_fiscale: str = Field(
        min_length=16,
        max_length=16,
        pattern=r"^[A-Z0-9]{16}$",
    )

    data_nascita: date
    telefono: str | None = Field(default=None, max_length=20)
    indirizzo: str | None = Field(default=None, max_length=50)

    @field_validator("nome", "cognome", mode="before")
    @classmethod
    def normalizza_nome(cls, valore):
        if isinstance(valore, str):
            return valore.strip()
        return valore

    @field_validator("email", mode="before")
    @classmethod
    def normalizza_email(cls, valore):
        if isinstance(valore, str):
            return valore.strip().lower()
        return valore

    @field_validator("codice_fiscale", mode="before")
    @classmethod
    def normalizza_codice_fiscale(cls, valore):
        if isinstance(valore, str):
            return valore.strip().upper()
        return valore

    # Controllo della data di nascita
    @field_validator("data_nascita")
    @classmethod
    def verifica_data_nascita(cls, valore):
        if valore > date.today():
            raise ValueError(
                "La data di nascita non può essere futura"
            )
        return valore

    # Controllo del limite bcrypt
    @field_validator("password", "conferma_password")
    @classmethod
    def verifica_lunghezza_password(cls, valore):
        if len(valore.encode("utf-8")) > 72:
            raise ValueError(
                "La password non può superare 72 byte"
            )
        return valore

    # Controllo della corrispondenza delle password
    @model_validator(mode="after")
    def verifica_password(self):
        if self.password != self.conferma_password:
            raise ValueError("Le password non coincidono")
        return self


class RegistrazioneRead(BaseModel):
    id_utente: int
    nome: str
    cognome: str
    email: str
    ruolo: str
    messaggio: str
