@echo off
title Piattaforma CPD PIO X - Avvio
cd /d "%~dp0"

docker info >nul 2>&1
if errorlevel 1 (
    echo Docker Desktop non e' in esecuzione.
    echo Avvia Docker Desktop e riprova.
    pause
    exit /b 1
)

echo Avvio dell'applicazione...
echo Il primo avvio potrebbe richiedere alcuni minuti.
echo.

docker compose up --build -d --wait

if errorlevel 1 (
    echo.
    echo Errore durante l'avvio dell'applicazione.
    pause
    exit /b 1
)

echo.
echo Applicazione avviata correttamente.
echo Frontend: http://localhost:5173
echo Swagger:  http://localhost:8000/docs

start "" "http://localhost:5173"
start "" "http://localhost:8000/docs"
pause