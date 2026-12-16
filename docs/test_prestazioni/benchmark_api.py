import argparse
import csv
import getpass
import http.client
import json
import math
import platform
import statistics
import time

from datetime import date, datetime
from pathlib import Path
from urllib.parse import urlencode

HOST = "127.0.0.1"
PORTA = 8000
TIMEOUT = 10

RICHIESTE_LETTURA = 100
RICHIESTE_LOGIN = 20
RISCALDAMENTO = 5

CARTELLA_BASE = Path(__file__).resolve().parent

# Esecuzione richiesta http
def richiesta_http(
    percorso,
    metodo="GET",
    token=None,
    corpo=None
):
    headers = {
        "Accept": "*/*",
        "Connection": "close"
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if corpo is not None:
        headers["Content-Type"] = (
            "application/x-www-form-urlencoded"
        )
    connessione = http.client.HTTPConnection(
        HOST,
        PORTA,
        timeout=TIMEOUT
    )
    stato = None
    contenuto = b""
    errore = ""
    inizio = time.perf_counter()
    try:
        connessione.request(
            metodo,
            percorso,
            body=corpo,
            headers=headers
        )
        risposta = connessione.getresponse()
        stato = risposta.status
        contenuto = risposta.read()
    except (OSError, http.client.HTTPException) as exc:
        errore = type(exc).__name__
    finally:
        fine = time.perf_counter()
        connessione.close()
    durata_ms = (fine - inizio) * 1000
    return stato, contenuto, durata_ms, errore


# Autenticazione
def autentica(ruolo):
    print(f"\nAutenticazione account {ruolo}")
    email = input("Email: ").strip()
    password = getpass.getpass("Password: ")
    corpo = urlencode({
        "username": email,
        "password": password
    }).encode("utf-8")
    stato, contenuto, _, errore = richiesta_http(
        "/auth/login",
        metodo="POST",
        corpo=corpo
    )
    if stato != 200 or errore:
        raise RuntimeError(
            f"Login {ruolo} non riuscito: "
            f"HTTP {stato}, {errore}"
        )
    dati = json.loads(contenuto)
    token = dati["access_token"]

    # Verifica del ruolo dell'account
    stato, contenuto, _, errore = richiesta_http(
        "/utenti/me",
        token=token
    )
    if stato != 200 or errore:
        raise RuntimeError(
            "Impossibile verificare il profilo."
        )
    profilo = json.loads(contenuto)
    if profilo["ruolo"] != ruolo:
        raise RuntimeError(
            f"L'account inserito non appartiene "
            f"al ruolo {ruolo}."
        )
    print(f"Autenticazione {ruolo} riuscita.")
    return token, profilo, corpo


# Validazione risposta
def valida_risposta(stato, contenuto, errore, tipo):
    if errore:
        return False, None, errore
    if stato != 200:
        return False, None, f"HTTP {stato}"
    if tipo == "pdf":
        valido = contenuto.startswith(b"%PDF-")
        return (
            valido,
            None,
            "" if valido else "PDF non valido"
        )
    try:
        dati = json.loads(contenuto)
    except (ValueError, UnicodeDecodeError):
        return False, None, "JSON non valido"
    if tipo == "lista":
        if not isinstance(dati, list):
            return False, None, "Lista non valida"
        return True, len(dati), ""
    if tipo == "login":
        valido = (
            isinstance(dati, dict)
            and bool(dati.get("access_token"))
        )
        return (
            valido,
            None,
            "" if valido else "Token assente"
        )
    if tipo == "disponibilita":
        if not isinstance(dati, dict):
            return False, None, "Risposta non valida"
        orari = dati.get("orari_disponibili")
        if not isinstance(orari, list):
            return False, None, "Orari non validi"
        return True, len(orari), ""
    if tipo == "profilo":
        valido = (
            isinstance(dati, dict)
            and "id_utente" in dati
            and "ruolo" in dati
        )
        return (
            valido,
            None,
            "" if valido else "Profilo non valido"
        )
    return False, None, "Tipo di risposta sconosciuto"


# Calcolo indici statistici
def percentile_95(valori):
    ordinati = sorted(valori)
    indice = math.ceil(
        0.95 * len(ordinati)
    ) - 1
    return ordinati[indice]
def calcola_statistiche(valori):
    if not valori:
        return {
            "media_ms": "",
            "mediana_ms": "",
            "minimo_ms": "",
            "massimo_ms": "",
            "p95_ms": "",
            "deviazione_standard_ms": ""
        }
    return {
        "media_ms": statistics.mean(valori),
        "mediana_ms": statistics.median(valori),
        "minimo_ms": min(valori),
        "massimo_ms": max(valori),
        "p95_ms": percentile_95(valori),
        "deviazione_standard_ms": (
            statistics.stdev(valori)
            if len(valori) > 1
            else ""
        )
    }

# Misura endpoint
def misura_endpoint(
    nome,
    percorso,
    ruolo,
    tipo,
    numero,
    riscaldamento,
    righe,
    metodo="GET",
    token=None,
    corpo=None
):
    print(f"\nTest: {nome}")
    print(f"{metodo} {percorso}")
    tempi = []
    successi = 0
    fallimenti = 0
    eseguite = 0
    riscaldamento_ok = True
    stato_test = "COMPLETATO"
    fasi = [
        ("riscaldamento", riscaldamento),
        ("misurazione", numero)
    ]
    for fase, ripetizioni in fasi:
        if not riscaldamento_ok:
            break
        for i in range(1, ripetizioni + 1):
            stato, contenuto, durata, errore = (
                richiesta_http(
                    percorso,
                    metodo,
                    token,
                    corpo
                )
            )
            valido, elementi, motivo = (
                valida_risposta(
                    stato,
                    contenuto,
                    errore,
                    tipo
                )
            )
            righe.append({
                "test": nome,
                "metodo": metodo,
                "endpoint": percorso,
                "ruolo": ruolo,
                "fase": fase,
                "richiesta": i,
                "stato_http": stato,
                "esito": "OK" if valido else "ERRORE",
                "tempo_ms": durata,
                "dimensione_byte": len(contenuto),
                "elementi_restituiti": elementi,
                "errore": motivo
            })
            if fase == "riscaldamento":
                if not valido:
                    riscaldamento_ok = False
                    stato_test = "RISCALDAMENTO_FALLITO"
                    print(

                        f"Riscaldamento fallito: {motivo}"
                    )
                    break
                continue
            eseguite += 1
            if valido:
                tempi.append(durata)
                successi += 1
            else:
                fallimenti += 1
                print(

                    f"Richiesta {i} fallita: {motivo}"
                )
            if stato in (401, 403):
                stato_test = "INTERROTTO_AUTORIZZAZIONE"
                break
            if i % 20 == 0 or i == ripetizioni:
                print(

                    f"Richieste completate: "
                    f"{i}/{ripetizioni}"
                )
    if fallimenti > 0 and stato_test == "COMPLETATO":
        stato_test = "COMPLETATO_CON_ERRORI"
    statistiche = calcola_statistiche(tempi)
    percentuale_successo = (

        successi / eseguite * 100
        if eseguite > 0
        else ""
    )
    risultato = {
        "test": nome,
        "metodo": metodo,
        "endpoint": percorso,
        "ruolo": ruolo,
        "stato_test": stato_test,
        "richieste_previste": numero,
        "richieste_eseguite": eseguite,
        "successi": successi,
        "fallimenti": fallimenti,
        "successo_percentuale": percentuale_successo,
        **statistiche
    }
    if tempi:
        print(

            f"Tempo medio: "
            f"{statistiche['media_ms']:.3f} ms"
        )
        print(

            f"P95: "
            f"{statistiche['p95_ms']:.3f} ms"
        )
    print(f"Successi: {successi}/{eseguite}")
    return risultato

def formatta_valore(valore):
    if isinstance(valore, float):
        return f"{valore:.3f}".replace(".", ",")
    if valore is None:
        return ""
    return valore

def salva_csv(percorso, righe):
    if not righe:
        return
    with open(
        percorso,
        "w",
        newline="",
        encoding="utf-8-sig"
    ) as file:
        scrittore = csv.DictWriter(
            file,
            fieldnames=list(righe[0].keys()),
            delimiter=";"
        )
        scrittore.writeheader()
        for riga in righe:
            scrittore.writerow({
                chiave: formatta_valore(valore)
                for chiave, valore in riga.items()
            })

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--scenario",
        choices=[
            "collaudo",
            "A_preliminare",
            "B_ampliato"
        ],
        default="collaudo"
    )
    parser.add_argument(
        "--rapido",
        action="store_true"
    )
    args = parser.parse_args()
    numero_lettura = (
        3 if args.rapido else RICHIESTE_LETTURA
    )
    numero_login = (
        3 if args.rapido else RICHIESTE_LOGIN
    )
    riscaldamento = (
        1 if args.rapido else RISCALDAMENTO
    )
    if args.rapido:
        scenario = f"{args.scenario}_rapido"
    else:
        scenario = args.scenario
    print("=" * 50)
    print("PIATTAFORMA CPD PIO X")
    print("BENCHMARK DELLE API")
    print("=" * 50)
    print(f"Scenario: {scenario}")
    id_esame = int(
        input("\nID esame diagnostico: ")
    )
    if id_esame <= 0:
        raise ValueError("ID esame non valido.")
    data_appuntamento = date.fromisoformat(
        input("Data appuntamento (AAAA-MM-GG): ")
    )
    if data_appuntamento < date.today():
        raise ValueError("Data appuntamento trascorsa.")
    id_referto_input = input(
        "ID prenotazione con referto "
        "(Invio per saltare il test): "
    ).strip()
    id_prenotazione_referto = (
        int(id_referto_input)
        if id_referto_input
        else None
    )
    token_paziente, _, corpo_login = autentica(
        "PAZIENTE"
    )
    token_medico, profilo_medico, _ = autentica(
        "MEDICO"
    )
    token_segreteria, _, _ = autentica(
        "SEGRETERIA"
    )
    token_admin, _, _ = autentica(
        "ADMIN"
    )
    id_medico = profilo_medico["id_utente"]
    query_disponibilita = urlencode({
        "id_esame": id_esame,
        "data_appuntamento": (
            data_appuntamento.isoformat()
        )
    })
    query_turni = urlencode({
        "id_medico": id_medico,
        "dal": data_appuntamento.isoformat()
    })
    test = [

        {
            "nome": "Autenticazione",
            "percorso": "/auth/login",
            "metodo": "POST",
            "ruolo": "PAZIENTE",
            "tipo": "login",
            "corpo": corpo_login,
            "numero": numero_login
        },
        {
            "nome": "Profilo personale",
            "percorso": "/utenti/me",
            "ruolo": "PAZIENTE",
            "tipo": "profilo",
            "token": token_paziente
        },
        {
            "nome": "Catalogo esami",
            "percorso": "/esami",
            "ruolo": "PUBBLICO",
            "tipo": "lista"
        },
        {
            "nome": "Elenco medici",
            "percorso": "/medici",
            "ruolo": "PUBBLICO",
            "tipo": "lista"
        },
        {
            "nome": "Ricerca disponibilita",
            "percorso": (
                "/prenotazioni/disponibilita?"
                + query_disponibilita
            ),
            "ruolo": "PAZIENTE",
            "tipo": "disponibilita",
            "token": token_paziente
        },
        {
            "nome": "Prenotazioni paziente",
            "percorso": "/prenotazioni/mie",
            "ruolo": "PAZIENTE",
            "tipo": "lista",
            "token": token_paziente
        },
        {
            "nome": "Appuntamenti medico",
            "percorso": "/prenotazioni/mie",
            "ruolo": "MEDICO",
            "tipo": "lista",
            "token": token_medico
        },
        {
            "nome": "Gestione prenotazioni",
            "percorso": "/prenotazioni",
            "ruolo": "SEGRETERIA",
            "tipo": "lista",
            "token": token_segreteria
        },
        {
            "nome": "Anagrafica pazienti",
            "percorso": "/utenti/pazienti",
            "ruolo": "SEGRETERIA",
            "tipo": "lista",
            "token": token_segreteria
        },
        {
            "nome": "Elenco utenti",
            "percorso": "/utenti",
            "ruolo": "ADMIN",
            "tipo": "lista",
            "token": token_admin
        },
        {
            "nome": "Consultazione turni",
            "percorso": "/turni?" + query_turni,
            "ruolo": "MEDICO",
            "tipo": "lista",
            "token": token_medico
        }
    ]
    if id_prenotazione_referto is not None:
        test.append({
            "nome": "Download referto",
            "percorso": (
                f"/prenotazioni/"
                f"{id_prenotazione_referto}/referto"
            ),
            "ruolo": "PAZIENTE",
            "tipo": "pdf",
            "token": token_paziente
        })
    else:
        print("\nTest download referto escluso.")
    timestamp = datetime.now().strftime(
        "%Y%m%d_%H%M%S_%f"
    )
    cartella = (
        CARTELLA_BASE
        / "risultati"
        / f"{scenario}_{timestamp}"
    )
    cartella.mkdir(parents=True, exist_ok=False)
    contesto = {
        "scenario": scenario,
        "data_esecuzione": (
            datetime.now().astimezone().isoformat()
        ),
        "sistema_operativo": platform.platform(),
        "processore": platform.processor(),
        "python": platform.python_version(),
        "server": f"http://{HOST}:{PORTA}",
        "richieste_lettura": numero_lettura,
        "richieste_login": numero_login,
        "riscaldamento": riscaldamento,
        "timeout_secondi": TIMEOUT,
        "modalita": "sequenziale",
        "connessione": "nuova connessione per richiesta",
        "id_esame": id_esame,
        "data_appuntamento": (
            data_appuntamento.isoformat()
        ),
        "id_medico": id_medico,
        "id_prenotazione_referto": (
            id_prenotazione_referto
        )
    }
    with open(
        cartella / "contesto.json",
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            contesto,
            file,
            indent=4,
            ensure_ascii=False
        )
    misurazioni = []
    riepilogo = []
    try:
        for configurazione in test:
            parametri = {
                "numero": numero_lettura,
                **configurazione
            }
            risultato = misura_endpoint(
                **parametri,
                riscaldamento=riscaldamento,
                righe=misurazioni
            )
            riepilogo.append(risultato)
    except KeyboardInterrupt:
        print("\nBenchmark interrotto dall'utente.")
    finally:
        salva_csv(
            cartella / "misurazioni_api.csv",
            misurazioni
        )
        salva_csv(
            cartella / "riepilogo_api.csv",
            riepilogo
        )
    print("\n" + "=" * 50)
    print("BENCHMARK TERMINATO")
    print("=" * 50)
    print(
        f"Endpoint elaborati: "
        f"{len(riepilogo)}/{len(test)}"
    )
    print("\nRisultati salvati in:")
    print(cartella)

if __name__ == "__main__":
    try:
        main()
    except (
        RuntimeError,
        ValueError,
        KeyError,
        OSError
    ) as errore:

        print(f"\nErrore: {errore}")
        raise SystemExit(1)