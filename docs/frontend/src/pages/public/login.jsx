import { useState } from "react";
import {
    Link,
    Navigate,
    useLocation,
} from "react-router-dom";

import {
    Eye,
    EyeOff,
    LogIn,
    ShieldCheck,
} from "lucide-react";

import useAutenticazione from "../../context/useautenticazione";
import { percorsoDashboard } from "../../routes/percorsiruoli";

import Logo from "../../components/logo";
import Pulsante from "../../components/pulsante";
import Messaggio from "../../components/messaggio";
import Caricamento from "../../components/caricamento";


function Login() {
    const location = useLocation();
    const registrazioneCompletata =
        location.state?.registrazioneCompletata;
    const {
        utente,
        autenticato,
        inCaricamento,
        login,
    } = useAutenticazione();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [passwordVisibile, setPasswordVisibile] =
        useState(false);

    const [errore, setErrore] = useState("");
    const [invio, setInvio] = useState(false);


    async function gestisciInvio(evento) {

        evento.preventDefault();

        setErrore("");
        setInvio(true);

        try {

            await login(
                email.trim(),
                password
            );

            setPassword("");

        } catch (errore) {

            setErrore(errore.message);

        } finally {

            setInvio(false);
        }
    }


    if (inCaricamento) {
        return <Caricamento />;
    }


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

            <div className="card scheda-autenticazione">

                <div className="logo-autenticazione">
                    <Logo compatto />
                </div>

                <div className="titolo-autenticazione">

                    <h1>Accedi alla piattaforma</h1>

                    <p className="text-muted">
                        Inserisci le tue credenziali
                        per accedere all'area riservata.
                    </p>

                </div>

                {registrazioneCompletata && (

                    <Messaggio tipo="success">
                        Registrazione completata con successo.
			Ora puoi accedere utilizzando
			email e password che hai scelto.
		    </Messaggio>

		)}

                {errore && (

                    <Messaggio
                        tipo="danger"
                        onChiudi={() => setErrore("")}
                    >
                        {errore}
                    </Messaggio>

                )}

                <form onSubmit={gestisciInvio}>

                    <div className="form-group">

                        <label
                            htmlFor="email"
                            className="form-label"
                        >
                            Indirizzo email
                        </label>

                        <input
                            id="email"
                            type="email"
                            className="form-control"
                            placeholder="nome@esempio.it"
                            autoComplete="username"
                            value={email}
                            onChange={evento =>
                                setEmail(evento.target.value)
                            }
                            required
                        />

                    </div>

                    <div className="form-group">

                        <label
                            htmlFor="password"
                            className="form-label"
                        >
                            Password
                        </label>

                        <div className="campo-password">

                            <input
                                id="password"
                                type={passwordVisibile
                                    ? "text"
                                    : "password"}
                                className="form-control"
                                placeholder="Inserisci la password"
                                autoComplete="current-password"
                                value={password}
                                onChange={evento =>
                                    setPassword(
                                        evento.target.value
                                    )
                                }
                                required
                            />

                            <button
                                type="button"
                                className="mostra-password"
                                aria-label={passwordVisibile
                                    ? "Nascondi password"
                                    : "Mostra password"}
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

                    <Pulsante
                        tipo="submit"
                        intero
                        disabilitato={invio}
                    >

                        <LogIn size={20} />

                        {invio
                            ? "Accesso in corso..."
                            : "Accedi"}

                    </Pulsante>

                </form>

                <div className="collegamento-autenticazione">

                    <p>
                        Non hai ancora un account?
                    </p>

                    <Link to="/registrazione">
                        Registrati come paziente
                    </Link>

                </div>

                <div className="nota-sicurezza">

                    <ShieldCheck size={18} />

                    <span>
                        Accesso riservato agli utenti autorizzati.
                    </span>

                </div>

            </div>

        </section>

    );
}

export default Login;
