import {
    BrowserRouter,
    Routes,
    Route,
} from "react-router-dom";

import Pubblico from "./layouts/pubblico";
import Riservato from "./layouts/riservato";
import ProtectedRoute from "./routes/protectedroute";
import Homepage from "./pages/public/homepage";
import Servizi from "./pages/public/servizi";
import Contatti from "./pages/public/contatti";
import Login from "./pages/public/login";
import Registrazione from "./pages/public/registrazione";
import NonTrovata from "./pages/public/non_trovata";


/* Area paziente */
import DashboardPaziente from "./pages/paziente/dashboard";
import NuovaPrenotazionePaziente from "./pages/paziente/nuovaprenotazione";
import PrenotazioniPaziente from "./pages/paziente/prenotazioni";
import RefertiPaziente from "./pages/paziente/referti";
import ProfiloPaziente from "./pages/paziente/profilo";


/* Area medico */
import DashboardMedico from "./pages/medico/dashboard";
import AppuntamentiMedico from "./pages/medico/appuntamenti";
import PazientiMedico from "./pages/medico/pazienti";
import RefertiMedico from "./pages/medico/referti";
import TurniMedico from "./pages/medico/turni";

/* Area Segreteria */
import DashboardSegreteria from "./pages/segreteria/dashboard";
import PrenotazioniSegreteria from "./pages/segreteria/prenotazioni"
import NuovaPrenotazioneSegreteria from "./pages/segreteria/nuovaprenotazione";
import PazientiSegreteria from "./pages/segreteria/pazienti";

/* Area admin */
import DashboardAdmin from "./pages/admin/dashboard";
import UtentiAdmin from "./pages/admin/utenti";


function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* AREA PUBBLICA */}
                <Route element={<Pubblico />}>
                    <Route
                        index
                        element={<Homepage />}
                    />
                    <Route
                        path="servizi"
                        element={<Servizi />}
                    />
                    <Route
                        path="contatti"
                        element={<Contatti />}
                    />
                    <Route
                        path="login"
                        element={<Login />}
                    />
                    <Route
                        path="registrazione"
                        element={<Registrazione />}
                    />
		    <Route
			path="*"
			element={<NonTrovata />}
		    />
                </Route>

                {/* AREA PAZIENTE */}
                <Route
                    element={
                        <ProtectedRoute
                            ruoli={["PAZIENTE"]}
                        />
                    }
                >
                    <Route
                        path="paziente"
                        element={<Riservato />}
                    >
                        <Route
                            index
                            element={<DashboardPaziente />}
                        />
                        <Route
                            path="nuova-prenotazione"
                            element={<NuovaPrenotazionePaziente />}
                        />
                        <Route
                            path="prenotazioni"
                            element={<PrenotazioniPaziente />}
                        />
                        <Route
                            path="referti"
                            element={<RefertiPaziente />}
                        />
                        <Route
                            path="profilo"
                            element={<ProfiloPaziente />}
                        />
                    </Route>
                </Route>

                {/* AREA MEDICO */}
                <Route
                    element={
                        <ProtectedRoute
                            ruoli={["MEDICO"]}
                        />
                    }
                >
                    <Route
                        path="medico"
                        element={<Riservato />}
                    >
                        <Route
                            index
                            element={<DashboardMedico />}
                        />
                        <Route
                            path="appuntamenti"
                            element={<AppuntamentiMedico />}
                        />
                        <Route
                            path="pazienti"
                            element={<PazientiMedico />}
                        />
                        <Route
                            path="referti"
                            element={<RefertiMedico />}
                        />
                        <Route
                            path="turni"
                            element={<TurniMedico />}
                        />
                    </Route>
                </Route>

                {/* AREA SEGRETERIA */}
                <Route
                    element={
                        <ProtectedRoute
                            ruoli={["SEGRETERIA"]}
                        />
                    }
                >
                    <Route
                        path="segreteria"
                        element={<Riservato />}
                    >
                        <Route
                            index
                            element={<DashboardSegreteria />}
                        />
                        <Route
                            path="prenotazioni"
                            element={<PrenotazioniSegreteria />}
                        />
                        <Route
                            path="nuova-prenotazione"
                            element={<NuovaPrenotazioneSegreteria />}
                        />
                        <Route
                            path="pazienti"
                            element={<PazientiSegreteria />}
                        />
                    </Route>
                </Route>

                {/* AREA AMMINISTRATORE */}
                <Route
                    element={
                        <ProtectedRoute
                            ruoli={["ADMIN"]}
                        />
                    }
                >
                    <Route
                        path="admin"
                        element={<Riservato />}
                    >
                        <Route
                            index
                            element={<DashboardAdmin />}
                        />
                        <Route
                            path="utenti"
                            element={<UtentiAdmin />}
                        />
                    </Route>
                </Route>              
            </Routes>
        </BrowserRouter>
    );
}
export default App;