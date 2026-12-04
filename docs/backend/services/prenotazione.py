from datetime import date, datetime, timedelta

from sqlalchemy import select, func
from sqlalchemy.orm import Session, aliased

from modelli import Esame, Medico, Paziente, Prenotazione, Turno, Utente
from modelli.associazioni import medico_esame
from schemi.prenotazione import PrenotazioneCreate, FasciaOraria, DisponibilitaRead, PrenotazioneRead, PrenotazioneDettaglioRead


class ErroreServizio(Exception):
    """Base degli errori di regola, il router li traduce in codici HTTP"""


class NonTrovato(ErroreServizio):
    pass


class NonPermesso(ErroreServizio):
    pass


class RegolaViolata(ErroreServizio):
    pass


class Conflitto(ErroreServizio):
    pass


def _determina_paziente(dati: PrenotazioneCreate, utente: Utente) -> int:
    """Un paziente prenota solo per sé, la segreteria indica il paziente"""
    if utente.ruolo == "PAZIENTE":
        if dati.id_paziente is not None and dati.id_paziente != utente.id_utente:
            raise NonPermesso("Un paziente può prenotare solo per se stesso")
        return utente.id_utente
    if dati.id_paziente is None:
        raise RegolaViolata("Indicare il paziente per cui si prenota")
    return dati.id_paziente



def _seleziona_medico(
    db: Session,
    dati: PrenotazioneCreate,
    ora_fine,
) -> Medico:
    """Seleziona il medico competente e disponibile con meno prenotazioni giornaliere"""

    # Ricerca dei medici attivi e competenti per l'esame
    medici = db.scalars(
        select(Medico)
        .join(
            medico_esame,
            medico_esame.c.id_medico == Medico.id_medico,
        )
        .join(Utente, Utente.id_utente == Medico.id_medico)
        .where(
            medico_esame.c.id_esame == dati.id_esame,
            Utente.attivo.is_(True),
        )
        .order_by(Medico.id_medico)
        .with_for_update(of=Medico)
    ).all()

    candidati = []

    for medico in medici:

        # Verifica che il turno copra l'intera durata dell'esame
        turno = db.scalars(
            select(Turno).where(
                Turno.id_medico == medico.id_medico,
                Turno.data_turno == dati.data_appuntamento,
                Turno.ora_inizio <= dati.ora_inizio,
                Turno.ora_fine >= ora_fine,
            )
        ).first()

        if turno is None:
            continue

        # Verifica delle sovrapposizioni
        sovrapposta = db.scalars(
            select(Prenotazione).where(
                Prenotazione.id_medico == medico.id_medico,
                Prenotazione.data_appuntamento == dati.data_appuntamento,
                Prenotazione.stato != "ANNULLATA",
                Prenotazione.ora_inizio < ora_fine,
                Prenotazione.ora_fine > dati.ora_inizio,
            )
        ).first()

        if sovrapposta is not None:
            continue

        # Verifica dell'appartenenza delle prenotazioni ai turni giornalieri del medico
        nei_turni = (
            select(Turno.id_turno)
            .where(
                Turno.id_medico == Prenotazione.id_medico,
                Turno.data_turno == Prenotazione.data_appuntamento,
                Turno.ora_inizio <= Prenotazione.ora_inizio,
                Turno.ora_fine >= Prenotazione.ora_fine,
            )
            .exists()
        )

        # Conteggio di tutte le prenotazioni giornaliere valide
        numero_prenotazioni = db.scalar(
            select(func.count(Prenotazione.id_prenotazione))
            .where(
                Prenotazione.id_medico == medico.id_medico,
                Prenotazione.data_appuntamento == dati.data_appuntamento,
                Prenotazione.stato != "ANNULLATA",
                nei_turni,
            )
        )

        candidati.append(
            (numero_prenotazioni, medico.id_medico, medico)
        )

    if not candidati:
        raise Conflitto(
            "Nessun medico disponibile per l'esame "
            "nella data e nell'orario richiesti"
        )

    # Ordinamento per numero di prenotazioni e ID medico
    candidati.sort(key=lambda candidato: (candidato[0], candidato[1]))

    return candidati[0][2]





def crea_prenotazione(
    db: Session, dati: PrenotazioneCreate, utente: Utente
) -> Prenotazione:

    id_paziente = _determina_paziente(dati, utente)

    paziente = db.get(
        Paziente, id_paziente, with_for_update=True
    )

    if paziente is None:
        raise NonTrovato("Paziente non trovato")

    esame = db.get(Esame, dati.id_esame)

    if esame is None or not esame.attivo:
        raise NonTrovato("Esame non trovato o non attivo")

    # Calcolo dell'orario di inizio e fine dell'esame
    inizio = datetime.combine(
        dati.data_appuntamento, dati.ora_inizio
    )

    fine = inizio + timedelta(minutes=esame.durata_minuti)

    if inizio <= datetime.now():
        raise RegolaViolata(
            "La prenotazione deve essere nel futuro"
        )

    if fine.date() != inizio.date():
        raise RegolaViolata(
            "L'esame non può terminare dopo la mezzanotte"
        )

    ora_fine = fine.time()

    # Verifica delle sovrapposizioni del paziente
    prenotazione_sovrapposta = db.scalars(
        select(Prenotazione).where(
            Prenotazione.id_paziente == id_paziente,
            Prenotazione.data_appuntamento == dati.data_appuntamento,
            Prenotazione.stato != "ANNULLATA",
            Prenotazione.ora_inizio < ora_fine,
            Prenotazione.ora_fine > dati.ora_inizio,
        )
    ).first()

    if prenotazione_sovrapposta is not None:
        raise Conflitto(
            "Il paziente ha già una prenotazione "
            "in questo intervallo orario"
        )

    # Assegnazione automatica del medico
    medico = _seleziona_medico(db, dati, ora_fine)

    # Creazione della prenotazione
    prenotazione = Prenotazione(
        id_paziente=id_paziente,
        id_medico=medico.id_medico,
        id_esame=dati.id_esame,
        id_creatore=utente.id_utente,
        data_appuntamento=dati.data_appuntamento,
        ora_inizio=dati.ora_inizio,
        ora_fine=ora_fine,
    )

    db.add(prenotazione)
    db.commit()
    db.refresh(prenotazione)

    return prenotazione



def elenco_mie_prenotazioni(db: Session, utente: Utente) -> list[Prenotazione]:
    """Le prenotazioni dell'utente, come paziente o come medico"""
    query = select(Prenotazione).order_by(
        Prenotazione.data_appuntamento.desc(), Prenotazione.ora_inizio.desc()
    )
    if utente.ruolo == "PAZIENTE":
        query = query.where(Prenotazione.id_paziente == utente.id_utente)
    elif utente.ruolo == "MEDICO":
        query = query.where(Prenotazione.id_medico == utente.id_utente)
    else:
        raise NonPermesso("Questo ruolo non ha prenotazioni personali")
    return list(db.scalars(query).all())


def annulla_prenotazione(
    db: Session, id_prenotazione: int, utente: Utente
) -> Prenotazione:
    """Annulla una prenotazione confermata e non ancora iniziata"""

    prenotazione = db.get(
        Prenotazione, id_prenotazione, with_for_update=True
    )

    # Controllo dell'esistenza e della proprietà
    if prenotazione is None or (
        utente.ruolo == "PAZIENTE"
        and prenotazione.id_paziente != utente.id_utente
    ):
        raise NonTrovato("Prenotazione non trovata")

    # Controllo dello stato
    if prenotazione.stato != "CONFERMATA":
        raise Conflitto(
            f"La prenotazione non è annullabile"
            f"(stato attuale: {prenotazione.stato})"
        )

    # Calcolo del tempo rimanente
    inizio = datetime.combine(
        prenotazione.data_appuntamento,
        prenotazione.ora_inizio,
    )

    adesso = datetime.now()

    if inizio <= adesso:
        raise RegolaViolata(
            "Non si può annullare una prenotazione"
            "già iniziata o passata"
        )

    # Limite di 48 ore per il paziente
    if utente.ruolo == "PAZIENTE":
        tempo_rimanente = inizio - adesso

        if tempo_rimanente < timedelta(hours=48):
            raise RegolaViolata(
                "Non è possibile annullare la prenotazione"
                "con meno di 48 ore di preavviso"
                "Contattare la segreteria."
            )

    # Aggiornamento dello stato e della data di annullamento
    prenotazione.stato = "ANNULLATA"
    prenotazione.data_annullamento = func.now()

    db.commit()
    db.refresh(prenotazione)

    return prenotazione



def calcola_disponibilita(
    db: Session,
    id_esame: int,
    data_appuntamento: date,
    utente: Utente,
    id_paziente: int | None = None,
) -> DisponibilitaRead:
    """Calcola gli orari disponibili per un esame"""

    # Determinazione del paziente
    if utente.ruolo == "PAZIENTE":
        if id_paziente is not None and id_paziente != utente.id_utente:
            raise NonPermesso(
                "Un paziente può consultare solo le proprie disponibilità"
            )
        id_paziente = utente.id_utente

    elif utente.ruolo == "SEGRETERIA":
        if id_paziente is None:
            raise RegolaViolata(
                "Indicare il paziente per cui si prenota"
            )

    else:
        raise NonPermesso("Ruolo non autorizzato")

    # Verifica dell'esistenza del paziente
    if db.get(Paziente, id_paziente) is None:
        raise NonTrovato("Paziente non trovato")

    # Verifica dell'esistenza dell'esame
    esame = db.get(Esame, id_esame)

    if esame is None or not esame.attivo:
        raise NonTrovato("Esame non trovato o non attivo")

    # Verifica della data
    adesso = datetime.now()

    if data_appuntamento < adesso.date():
        raise RegolaViolata(
            "Non è possibile consultare una data passata"
        )

    durata = timedelta(minutes=esame.durata_minuti)
    intervallo = timedelta(minutes=15)

    # Ricerca dei turni dei medici attivi e competenti
    turni = db.scalars(
        select(Turno)
        .join(Medico, Medico.id_medico == Turno.id_medico)
        .join(
            medico_esame,
            medico_esame.c.id_medico == Medico.id_medico,
        )
        .join(Utente, Utente.id_utente == Medico.id_medico)
        .where(
            medico_esame.c.id_esame == id_esame,
            Utente.attivo.is_(True),
            Turno.data_turno == data_appuntamento,
        )
    ).all()

    # Identificazione dei medici coinvolti
    id_medici = {turno.id_medico for turno in turni}

    # Ricerca delle prenotazioni dei medici
    prenotazioni_medici = db.scalars(
        select(Prenotazione).where(
            Prenotazione.id_medico.in_(id_medici),
            Prenotazione.data_appuntamento == data_appuntamento,
            Prenotazione.stato != "ANNULLATA",
        )
    ).all()

    # Raggruppamento delle prenotazioni per medico
    occupazioni_medici = {}

    for prenotazione in prenotazioni_medici:
        occupazioni_medici.setdefault(
            prenotazione.id_medico, []
        ).append(prenotazione)

    # Ricerca delle prenotazioni del paziente
    prenotazioni_paziente = db.scalars(
        select(Prenotazione).where(
            Prenotazione.id_paziente == id_paziente,
            Prenotazione.data_appuntamento == data_appuntamento,
            Prenotazione.stato != "ANNULLATA",
        )
    ).all()

    # Insieme degli orari disponibili, senza duplicati
    orari_disponibili = set()

    for turno in turni:

        inizio_turno = datetime.combine(
            data_appuntamento, turno.ora_inizio
        )

        fine_turno = datetime.combine(
            data_appuntamento, turno.ora_fine
        )

        # Allineamento al quarto d'ora successivo
        orario = inizio_turno.replace(
            second=0, microsecond=0
        )

        if orario < inizio_turno:
            orario += timedelta(minutes=1)

        minuti_aggiuntivi = (-orario.minute) % 15
        orario += timedelta(minutes=minuti_aggiuntivi)

        # Prenotazioni del medico del turno
        occupazioni = occupazioni_medici.get(
            turno.id_medico, []
        )

        # Generazione delle fasce orarie
        while orario + durata <= fine_turno:

            fine_esame = orario + durata

            if orario > adesso:

                # Controllo delle sovrapposizioni del medico
                medico_occupato = any(
                    p.ora_inizio < fine_esame.time()
                    and p.ora_fine > orario.time()
                    for p in occupazioni
                )

                # Controllo delle sovrapposizioni del paziente
                paziente_occupato = any(
                    p.ora_inizio < fine_esame.time()
                    and p.ora_fine > orario.time()
                    for p in prenotazioni_paziente
                )

                if not medico_occupato and not paziente_occupato:
                    orari_disponibili.add(
                        (orario.time(), fine_esame.time())
                    )

            orario += intervallo

    # Ordinamento cronologico degli orari disponibili
    fasce = [
        FasciaOraria(
            ora_inizio=inizio,
            ora_fine=fine,
        )
        for inizio, fine in sorted(orari_disponibili)
    ]

    return DisponibilitaRead(
        id_esame=id_esame,
        data_appuntamento=data_appuntamento,
        durata_minuti=esame.durata_minuti,
        orari_disponibili=fasce,
    )


def elenco_prenotazioni(
    db: Session,
    data_appuntamento: date | None = None,
    id_paziente: int | None = None,
    id_medico: int | None = None,
    id_esame: int | None = None,
    stato: str | None = None,
) -> list[PrenotazioneDettaglioRead]:
    """Restituisce le prenotazioni dettagliate per la segreteria"""

    # Alias della tabella Utente
    utente_paziente = aliased(Utente)
    utente_medico = aliased(Utente)

    # Costruzione della query
    query = (
        select(
            Prenotazione,
            utente_paziente.nome.label("nome_paziente"),
            utente_paziente.cognome.label("cognome_paziente"),
            utente_medico.nome.label("nome_medico"),
            utente_medico.cognome.label("cognome_medico"),
            Esame.nome.label("nome_esame"),
        )
        .join(
            utente_paziente,
            utente_paziente.id_utente == Prenotazione.id_paziente,
        )
        .join(
            utente_medico,
            utente_medico.id_utente == Prenotazione.id_medico,
        )
        .join(
            Esame,
            Esame.id_esame == Prenotazione.id_esame,
        )
    )

    # Applicazione dei filtri facoltativi
    if data_appuntamento is not None:
        query = query.where(
            Prenotazione.data_appuntamento == data_appuntamento
        )

    if id_paziente is not None:
        query = query.where(
            Prenotazione.id_paziente == id_paziente
        )

    if id_medico is not None:
        query = query.where(
            Prenotazione.id_medico == id_medico
        )

    if id_esame is not None:
        query = query.where(
            Prenotazione.id_esame == id_esame
        )

    if stato is not None:
        stato = stato.strip().upper()

        if stato not in (
            "CONFERMATA",
            "COMPLETATA",
            "ANNULLATA",
        ):
            raise RegolaViolata(
                "Stato della prenotazione non valido"
            )

        query = query.where(
            Prenotazione.stato == stato
        )

    # Ordinamento delle prenotazioni
    query = query.order_by(
        Prenotazione.data_appuntamento.desc(),
        Prenotazione.ora_inizio.asc(),
        Prenotazione.id_prenotazione.asc(),
    )

    risultati = db.execute(query).all()

    prenotazioni = []

    for riga in risultati:
        prenotazione = riga[0]

        dati_base = PrenotazioneRead.model_validate(
            prenotazione
        ).model_dump()

        prenotazioni.append(
            PrenotazioneDettaglioRead(
                **dati_base,
                nome_paziente=riga.nome_paziente,
                cognome_paziente=riga.cognome_paziente,
                nome_medico=riga.nome_medico,
                cognome_medico=riga.cognome_medico,
                nome_esame=riga.nome_esame,
            )
        )

    return prenotazioni
