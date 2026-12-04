from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from database import get_db
from routers import esami, medici, specializzazioni, autenticazione, utenti, prenotazioni, referti, turni

app = FastAPI(title="Piattaforma Centro Polidiagnostico Pio X")
app.include_router(esami.router)
app.include_router(medici.router)
app.include_router(specializzazioni.router)
app.include_router(autenticazione.router)
app.include_router(utenti.router)
app.include_router(prenotazioni.router)
app.include_router(referti.router)
app.include_router(turni.router)  


origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

# Configurazione CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/salute")
def salute():
    """Controlla che il server sia in esecuzione"""
    return {"stato": "ok"}


@app.get("/salute/db")
def salute_db(db: Session = Depends(get_db)):
    """Controlla che il database sia raggiungibile"""
    db.execute(text("SELECT 1"))
    return {"database": "raggiungibile"}
