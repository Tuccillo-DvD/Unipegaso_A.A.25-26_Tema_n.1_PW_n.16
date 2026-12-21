# Unipegaso_A.A.25-26_Tema_n.1_PW_n.16
Tema n.1: La digitalizzazione dell'impresa. PW16: Sviluppo di una applicazione full-stack API-based per un'organizzazione del settore sanitario.
Come richiesto dalla traccia, l'applicazione full-stack è sviluppata per la digitalizzazione di un'azienda del settore sanitario andando a gestire
le funzioni principali di un centro polidiagnostico. Le principali operazioni che il centro prevede sono la gestione delle prenotazioni, la ricerca
della disponibilità e l'assegnazione automatica di un medico specializzato. L'applicazione quindi riconosce 4 tipologie di utenti: Paziente, Medico,
Segreteria e Amministratore, ciascun utente avrà accesso ad una dashboard personalizzata per il proprio ruolo dove sono presenti dei collegamenti
rapidi alle varie operazioni possibili. 

## Installazione e avvio dell'applicazione
La Piattaforma CPD PIO X può essere installata ed eseguita
localmente mediante Docker Compose, senza configurare
manualmente il frontend, il backend e il database.

### Prerequisiti
- Docker Desktop con Docker Compose.
- Connessione Internet per il primo avvio.
- Browser web.

Docker Desktop è scaricabile dal sito ufficiale:
https://www.docker.com/products/docker-desktop/

### Download del progetto
1. Selezionare il pulsante `Code` nella repository GitHub.
2. Selezionare `Download ZIP`.
3. Estrarre completamente l'archivio scaricato.
4. Aprire la cartella principale del progetto.

### Avvio rapido su Windows
1. Avviare Docker Desktop e attendere che sia operativo.
2. Eseguire il file `avvia.bat` con un doppio clic.
3. Attendere il completamento dell'avvio.

Il primo avvio potrebbe richiedere alcuni minuti per il
download delle immagini e l'installazione delle dipendenze.
Al termine verranno aperte automaticamente nel browser
l'applicazione web e la documentazione Swagger.

### Avvio tramite terminale
In alternativa, dalla cartella principale del progetto,
eseguire:
docker compose up --build -d --wait

### Inizializzazione del database
Al primo avvio il database PostgreSQL viene inizializzato
automaticamente mediante gli script SQL presenti nella
cartella `docker/database`.
L'ambiente contiene dati fittizi a scopo dimostrativo,
comprendenti utenti, medici, specializzazioni, esami
e turni dei medici relativi a gennaio 2027.
Per verificare le funzionalità di ricerca delle disponibilità
e prenotazione, selezionare una data futura compresa nel
periodo per il quale sono stati predisposti i turni.

### Arresto dell'applicazione
Su Windows, eseguire il file `arresta.bat` con un doppio clic.
In alternativa, utilizzare il comando:
docker compose down


## Funzionalità della piattaforma
Un paziente può prenotare un esame autonomamente senza bisogno di contattare la segreteria, basta andare nella sezione apposita e compilare i campi.

Quando un paziente sceglie l'esame e la data in cui intende prenotarlo, il sistema mostra gli orari disponibili considerando i medici abilitati per
quell'esame, i turni lavorativi, la durata dell'esame, le prenotazioni già registrate ed eventuali sovrapposizioni temporali.

A questo punto il paziente conferma la prenotazione e il medico viene assegnato automaticamente dal backend, il medico assegnato sarà sempre quello
che in quell'intervallo di tempo sarà ovviamente libero e avrà meno appuntamenti nella giornata, così da bilanciare il carico di lavoro tra medici.

L'applicazione comprende anche delle funzionalità presenti in tutte le piattaforme simili come l'autenticazione, quindi la possibilità di registrarsi
e accedere con proprie credenziali, la possibilità di annullare una prenotazione con la regola dell'accettazione dell'annullamento fino alle 48 ore
precedenti all'appuntamento, la gestione dei referti online che soltanto il medico assegnato potrà caricare in piattaforma a esame completato e il
paziente potrà scaricarlo nella sezione apposita della sua area personale.

## Architettura del programma

L'applicazione è organizzata in un'architettura a 3 livelli: Database implementato mediante PostgreSQL per la memorizzazione dei dati; Backend sviluppato
in Python con il framework FastAPI per la gestione della logica applicativa, l'autenticazione e l'elaborazione delle richieste; Frontend in cui ho usato 
il framework React con il tool Vite per gestire l'interfaccia grafica e l'interazione con l'utente. Il collegamento tra backend e frontend avviene attraverso
API REST con richieste http e scambio dati in formato JSON. Invece tra backend e database la comunicazione avviene utilizzando SQLAlchemy come ORM
(Object-relational mapping).

## Tecnologie utilizzate

-Database -> PostgreSQL
-Driver PostgreSQL -> psycopg2
-ORM -> SQLAlchemy
-Linguaggio backend -> Python
-Framework backend -> FastAPI
-Server ASGI -> Uvicorn
-Validazione dati -> Pydantic
-Documentazione API -> Swagger UI, OpenAPI
-Linguaggi frontend -> JavaScript, HTML, CSS
-Framework frontend -> React
-Icone -> Lucide React
-Navigazione -> React Router
-Build tool -> Vite
-Autenticazione -> JWT
-Hash password -> bcrypt
-Versionamento -> Git, Github

Le dipendenze del backend sono nei file 'librerie.txt' e 'librerie-bloccate.txt', mentre quelle del frontend sono definite nei file 'package.json' e 'package-lock.json'.

## Prerequisiti

Per poter procedere con l'installazione per un sistema operativo Windows è necessario avere i seguenti strumenti: Git, Python, PostgreSQL, pgAdmin o psql,
Node.js, npm. Le versioni utilizzate dall'applicazione sono: Windows 10 pro, Python 3.13.17, PostgreSQL 18.7, Node.js 26.14.0, npm 11.21.3

## Documentazione API

La documentazione è generata automaticamente da FastAPI con lo standard OpenAPI. Qui sotto sono allegati screenshot di Swagger che mostrano delle funzioni importanti.

![Documentazione_swagger1](docs/screenshot_secondari/Swagger1.JPG)
![Documentazione_swagger2](docs/screenshot_secondari/Swagger2.JPG)
![Documentazione_swagger3](docs/screenshot_secondari/Swagger3.JPG)

## API autenticazione e login

L'autenticazione consente la corretta divisione dei ruoli utente, in modo da non permettere ai ruoli di accedere a funzionalità di altri ruoli.
Attraverso una verifica delle credenziali, poi genera un token JWT che autorizza le richieste backend.
![Swagger_autenticazione](docs/screenshot_secondari/Swagger_autenticazione.JPG)
![Pagina_login](docs/screenshot_secondari/Pagina_login.JPG)

## Registrazione nuovo paziente

C'è anche la possibilità per un nuovo paziente di registrarsi.
![Pagina_registrazione1](docs/screenshot_secondari/Pagina_registrazione.JPG)
![Pagina_registrazione2](docs/screenshot_secondari/Pagina_registrazione2.JPG)

## Dashboard dei 4 ruoli

Successivamente al login si viene reindirizzati alla propria dashboard.
![Dashboard_paziente](docs/screenshot_secondari/Dashboard_paziente.JPG)
![Dashboard_medico](docs/screenshot_secondari/Dashboard_medico.JPG)
![Dashboard_segreteria](docs/screenshot_secondari/Dashboard_segreteria.JPG)
![Dashboard_admin](docs/screenshot_secondari/Dashboard_admin.JPG)

## Annullamento prenotazione

L'applicazione consente ad un paziente di annullare autonomamente un appuntamento fino a 48 ore prima, dopodichè per annullarlo dovrà contattare
la segreteria che valuterà la richiesta. Dopo l'annullamento lo stato della prenotazione passa a 'ANNULLATA' e viene liberato l'intervallo temporale.
![Annullamento_prenotazione1](docs/screenshot_secondari/Annullamento_prenotazione1.JPG)
![Annullamento_prenotazione2](docs/screenshot_secondari/Annullamento_prenotazione2.JPG)
![Swagger_annullamento](docs/screenshot_secondari/Swagger_annullamento.JPG)

## Gestione dei referti

Il medico assegnato ad una prenotazione potrà caricare il referto tramite documento PDF, dopo il quale lo stato della prenotazione diventa 'COMPLETATA'
e il paziente vedrà il referto nella sua area personale e potrà scaricarlo.
![Caricamento_referto](docs/screenshot_secondari/Caricamento_referto.JPG)
![Referto_paziente](docs/screenshot_secondari/Referto_paziente.JPG)
![Swagger_referto1](docs/screenshot_secondari/Swagger_referto1.JPG)
![Swagger_referto2](docs/screenshot_secondari/Swagger_referto2.JPG)

