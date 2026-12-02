import "./bootstrap";

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./spa/app";
import { registerServiceWorker } from "./spa/registerServiceWorker";
import { setDeferredPrompt } from "./spa/pwaInstallStore";

window.addEventListener("beforeinstallprompt", (event) => {
    console.log("Smart Care PWA beforeinstallprompt fired at app entry");

    event.preventDefault();
    setDeferredPrompt(event);
});

// console.log("React Start");

registerServiceWorker();

ReactDOM.createRoot(document.getElementById("app")).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);