
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import Autenticazione from "./context/autenticazione";

createRoot(
    document.getElementById("root")
).render(

    <StrictMode>

        <Autenticazione>

            <App />

        </Autenticazione>

    </StrictMode>

);
