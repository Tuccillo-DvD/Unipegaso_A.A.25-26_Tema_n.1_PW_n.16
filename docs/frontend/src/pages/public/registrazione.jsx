import { useState } from "react";
import {
    Link,
    Navigate,
    useNavigate,
} from "react-router-dom";

import {
    UserRound,
    Contact,
    LockKeyhole,
    UserPlus,
    Eye,
    EyeOff,
    Info,
} from "lucide-react";

import { registraPaziente } from "../../services/autenticazione";
import useAutenticazione from "../../context/useautenticazione";
import { percorsoDashboard } from "../../routes/percorsiruoli";
import Logo from "../../components/logo";
import Pulsante from "../../components/pulsante";
import Messaggio from "../../components/messaggio";
import Caricamento from "../../components/caricamento";


/* Dati iniziali */
const datiIniziali = {
    nome: "",
    cognome: "",
    codice_fiscale: "",
    data_nascita: "",
    telefono: "",
    indirizzo: "",
    email: "",
    password: "",
    conferma_password: "",
};


/* Recupero della data odierna */
function dataOdierna() {

    const oggi = new Date();

    const anno = oggi.getFullYear();

    const mese = String(
        oggi.getMonth() + 1
    ).padStart(2, "0");

    const giorno = String(
        oggi.getDate()
    ).padStart(2, "0");

    return `${anno}-${mese}-${giorno}`;
}


/* Pagina di registrazione */
function Registrazione() {

    const navigate = useNavigate();

    const {
        utente,
        autenticato,
        inCaricamento,
    } = useAutenticazione();


    /* Stato */
    const [dati, setDati] =
        useState(datiIniziali);

    const [errore, setErrore] =
        useState("");

    const [invio, setInvio] =
        useState(false);

    const [passwordVisibile, setPasswordVisibile] =
        useState(false);

    const [
        confermaVisibile,
        setConfermaVisibile,
    ] = useState(false);


    /* Aggiornamento dei campi */
    function aggiornaCampo(evento) {

        const { name, value } = evento.target;

        setDati(precedenti => ({

            ...precedenti,

            [name]: name === "codice_fiscale"
                ? value.toUpperCase()
                : value,

        }));

        setErrore("");
    }


    /* Validazione dati */
    function validaDati() {

        if (
            !dati.nome.trim() ||
            !dati.cognome.trim()
        ) {

            return "Inserire nome e cognome.";
        }

        if (
            !/^[A-Z0-9]{16}$/.test(
                dati.codice_fiscale
            )
        ) {

            return (
                "Il codice fiscale deve contenere " +
                "16 caratteri alfanumerici."
            );
        }

        if (!dati.data_nascita) {

            return "Inserire la data di nascita.";
        }

        if (dati.data_nascita > dataOdierna()) {

            return (
                "La data di nascita non può " +
                "essere futura."
            );
        }

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                dati.email.trim()
            )
        ) {

            return "Inserire un indirizzo email valido.";
        }

        if ([...dati.password].length < 5) {

            return (
                "La password deve contenere " +
                "almeno 5 caratteri."
            );
        }

        const lunghezzaPassword =
            new TextEncoder()
                .encode(dati.password)
                .length;

        if (lunghezzaPassword > 72) {

            return (
                "La password non può superare 72 byte."
            );
        }

        if (
            dati.password !==
            dati.conferma_password
        ) {

            return "Le password non coincidono.";
        }

        return "";
    }


    /* Invio */
    async function gestisciInvio(evento) {

        evento.preventDefault();
        if (invio) {
            return;
        }

        setErrore("");

        const erroreValidazione = validaDati();

        if (erroreValidazione) {

            setErrore(erroreValidazione);
            return;
        }

        setInvio(true);

        try {

            const datiRegistrazione = {

                nome: dati.nome.trim(),
                cognome: dati.cognome.trim(),
                codice_fiscale:
                    dati.codice_fiscale.toUpperCase(),
                data_nascita: dati.data_nascita,
                telefono:
                    dati.telefono.trim() || null,
                indirizzo:
                    dati.indirizzo.trim() || null,
                email:
                    dati.email.trim().toLowerCase(),
                password: dati.password,
                conferma_password:
                    dati.conferma_password,

            };


            await registraPaziente(
                datiRegistrazione
            );


            setDati(datiIniziali);
            navigate("/login", {

                replace: true,
                state: {

                    registrazioneCompletata: true,

                },

            });

        } catch (errore) {

            setErrore(errore.message);

        } finally {

            setInvio(false);

        }
    }


    /* Verifica della sessione */
    if (inCaricamento) {

        return <Caricamento />;

    }


    /* Utente già autenticato */
    if (autenticato) {

        return (

            <Navigate
                to={percorsoDashboard(utente.ruolo)}
                replace
            />

        );
    }


    return (

        <section className="pagina-autenticazione">
            <div className="card scheda-autenticazione scheda-registrazione">
                <div className="logo-autenticazione">
                    <Logo compatto />
                </div>

                <div className="titolo-autenticazione">
                    <h1>Crea il tuo account</h1>
                    <p className="text-muted">
                        Registrati come paziente
                        e accedi ai servizi digitali
                        del centro.
                    </p>
                </div>

                <form onSubmit={gestisciInvio}>

                    {/* Dati anagrafici */}
                    <fieldset className="registrazione-sezione">
                        <legend>
                            <UserRound size={22} />
                            Dati anagrafici
                        </legend>

                        <div className="registrazione-griglia">
                            <div className="form-group">
                                <label
                                    htmlFor="nome"
                                    className="form-label"
                                >
                                    Nome *
                                </label>
                                <input
                                    id="nome"
                                    name="nome"
                                    type="text"
                                    className="form-control"
                                    autoComplete="given-name"
                                    placeholder="Inserisci il nome"
                                    value={dati.nome}
                                    onChange={aggiornaCampo}
                                    maxLength={50}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label
                                    htmlFor="cognome"
                                    className="form-label"
                                >
                                    Cognome *
                                </label>
                                <input
                                    id="cognome"
                                    name="cognome"
                                    type="text"
                                    className="form-control"
                                    autoComplete="family-name"
                                    placeholder="Inserisci il cognome"
                                    value={dati.cognome}
                                    onChange={aggiornaCampo}
                                    maxLength={50}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label
                                    htmlFor="codice_fiscale"
                                    className="form-label"
                                >
                                    Codice fiscale *
                                </label>
                                <input
                                    id="codice_fiscale"
                                    name="codice_fiscale"
                                    type="text"
                                    className="form-control"
                                    placeholder="16 caratteri"
                                    value={dati.codice_fiscale}
                                    onChange={aggiornaCampo}
                                    minLength={16}
                                    maxLength={16}
                                    pattern="[A-Z0-9]{16}"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label
                                    htmlFor="data_nascita"
                                    className="form-label"
                                >
                                    Data di nascita *
                                </label>
                                <input
                                    id="data_nascita"
                                    name="data_nascita"
                                    type="date"
                                    className="form-control"
                                    autoComplete="bday"
                                    value={dati.data_nascita}
                                    onChange={aggiornaCampo}
                                    max={dataOdierna()}
                                    required
                                />
                            </div>
                        </div>
                    </fieldset>


                    {/* Recapiti */}
                    <fieldset className="registrazione-sezione">
                        <legend>
                            <Contact size={22} />
                            Recapiti
                        </legend>

                        <div className="form-group">
                            <label
                                htmlFor="email"
                                className="form-label"
                            >
                                Indirizzo email *
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                className="form-control"
                                autoComplete="email"
                                placeholder="nome@esempio.it"
                                value={dati.email}
                                onChange={aggiornaCampo}
                                maxLength={100}
                                required
                            />
                        </div>

                        <div className="registrazione-griglia">
                            <div className="form-group">
                                <label
                                    htmlFor="telefono"
                                    className="form-label"
                                >
                                    Telefono
                                </label>
                                <input
                                    id="telefono"
                                    name="telefono"
                                    type="tel"
                                    className="form-control"
                                    autoComplete="tel"
                                    placeholder="Numero di telefono"
                                    value={dati.telefono}
                                    onChange={aggiornaCampo}
                                    maxLength={20}
                                />
                            </div>

                            <div className="form-group">
                                <label
                                    htmlFor="indirizzo"
                                    className="form-label"
                                >
                                    Indirizzo
                                </label>

                                <input
                                    id="indirizzo"
                                    name="indirizzo"
                                    type="text"
                                    className="form-control"
                                    autoComplete="street-address"
                                    placeholder="Via e numero civico"
                                    value={dati.indirizzo}
                                    onChange={aggiornaCampo}
                                    maxLength={50}
                                />
                            </div>
                        </div>
                    </fieldset>


                    {/* Credenziali di accesso */}
                    <fieldset className="registrazione-sezione">
                        <legend>
                            <LockKeyhole size={22} />
                            Credenziali di accesso
                        </legend>

                        <div className="registrazione-griglia">
                            <div className="form-group">
                                <label
                                    htmlFor="password"
                                    className="form-label"
                                >
                                    Password *
                                </label>
                                <div className="campo-password">
                                    <input
                                        id="password"
                                        name="password"
                                        type={
                                            passwordVisibile
                                                ? "text"
                                                : "password"
                                        }
                                        className="form-control"
                                        autoComplete="new-password"
                                        placeholder="Almeno 5 caratteri"
                                        value={dati.password}
                                        onChange={aggiornaCampo}
                                        minLength={5}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="mostra-password"
                                        aria-label={
                                            passwordVisibile
                                                ? "Nascondi password"
                                                : "Mostra password"
                                        }
                                        aria-pressed={passwordVisibile}
                                        onClick={() =>
                                            setPasswordVisibile(
                                                precedente => !precedente
                                            )
                                        }
                                    >
                                        {passwordVisibile
                                            ? <EyeOff size={20} />
                                            : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>

                            <div className="form-group">
                                <label
                                    htmlFor="conferma_password"
                                    className="form-label"
                                >
                                    Conferma password *
                                </label>
                                <div className="campo-password">
                                    <input
                                        id="conferma_password"
                                        name="conferma_password"
                                        type={
                                            confermaVisibile
                                                ? "text"
                                                : "password"
                                        }
                                        className="form-control"
                                        autoComplete="new-password"
                                        placeholder="Ripeti la password"
                                        value={dati.conferma_password}
                                        onChange={aggiornaCampo}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="mostra-password"
                                        aria-label={
                                            confermaVisibile
                                                ? "Nascondi conferma password"
                                                : "Mostra conferma password"
                                        }
                                        aria-pressed={confermaVisibile}
                                        onClick={() =>
                                            setConfermaVisibile(
                                                precedente => !precedente
                                            )
                                        }
                                    >
                                        {confermaVisibile
                                            ? <EyeOff size={20} />
                                            : <Eye size={20} />}
                                    </button>
                                </div>

                                {dati.conferma_password &&
                                    dati.password !==
                                    dati.conferma_password && (

                                        <span className="form-error">
                                            Le password non coincidono.
                                        </span>
                                    )}
                            </div>
                        </div>
                    </fieldset>


                    {/* Indicazioni per la compilazione */}
                    <div className="registrazione-nota">
                        <Info
                            size={18}
                            aria-hidden="true"
                        />
                        <p>
                            I campi contrassegnati con *
                            sono obbligatori.
                        </p>
                    </div>

                    {/* Messaggi di errore */}
                    {errore && (

                        <div className="registrazione-errore">
                            <Messaggio
                                tipo="danger"
                                onChiudi={() => setErrore("")}
                            >
                                {errore}
                            </Messaggio>
                        </div>

                    )}


                    {/* Pulsante di registrazione */}
                    <Pulsante
                        tipo="submit"
                        intero
                        disabilitato={invio}
                    >
                        <UserPlus size={20} />
                        {invio
                            ? "Registrazione in corso..."
                            : "Registrati"}
                    </Pulsante>
                </form>


                <div className="collegamento-autenticazione">
                    <p>Hai già un account?</p>
                    <Link to="/login">
                        Accedi alla piattaforma
                    </Link>
                </div>


                <div className="nota-sicurezza">
                    <Info
                        size={18}
                        aria-hidden="true"
                    />
                    <span>
                        Progetto universitario dimostrativo.
                        Utilizzare esclusivamente dati fittizi.
                    </span>
                </div>
            </div>
        </section>
    );
}

export default Registrazione;
