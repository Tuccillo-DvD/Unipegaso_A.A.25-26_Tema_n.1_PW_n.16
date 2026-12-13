import { Link } from "react-router-dom";

function Fondo() {
    const anno = new Date().getFullYear();

    return (
        <footer className="fondo">
            <div className="container">
                <div className="fondo-contenuto">

                    <div className="fondo-sezione">
                        <h3>Centro Polidiagnostico Pio X</h3>

                        <p>
                            Piattaforma digitale per la gestione
                            delle prenotazioni e la consultazione
                            dei referti medici.
                        </p>
                    </div>

                    <div className="fondo-sezione">
                        <h3>Collegamenti utili</h3>

                        <Link to="/">Home</Link>
                        <Link to="/servizi">Servizi ed esami</Link>
                        <Link to="/contatti">Contatti</Link>
                    </div>

                    <div className="fondo-sezione">
                        <h3>Area personale</h3>

                        <Link to="/login">Accedi</Link>
                        <Link to="/registrazione">Registrati</Link>
                    </div>
                </div>

                <div className="fondo-inferiore">
                    <p>
                        &copy; {anno} Centro Polidiagnostico Pio X
                    </p>

                    <p>
                        Progetto universitario dimostrativo
                    </p>
                </div>
            </div>
        </footer>
    );
}

export default Fondo;
