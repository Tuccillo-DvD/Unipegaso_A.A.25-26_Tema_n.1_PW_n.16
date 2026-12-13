import { Outlet } from "react-router-dom";
import Intestazione from "../components/intestazione";
import Fondo from "../components/fondo";

function Pubblico() {
    return (
        <div className="layout-pubblico">

            <Intestazione />

            <main className="contenuto-pubblico">
                <Outlet />
            </main>

            <Fondo />

        </div>
    );
}

export default Pubblico;
