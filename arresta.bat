@echo off
title Piattaforma CPD PIO X - Arresto
cd /d "%~dp0"

echo Arresto dell'applicazione...

docker compose down

if errorlevel 1 (
    echo.
    echo Errore durante l'arresto dell'applicazione.
    pause
    exit /b 1
)

echo.
echo Applicazione arrestata correttamente.
echo I dati e i referti sono stati conservati.

pause