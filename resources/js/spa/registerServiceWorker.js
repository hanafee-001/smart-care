export function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) {
        console.warn("Service Worker is not supported in this browser.");
        return;
    }

    if (!window.isSecureContext) {
        console.warn(
            "Service Worker requires HTTPS or localhost. Current origin is not secure:",
            window.location.origin
        );
        return;
    }

    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("/sw.js?v=7")
            .then((registration) => {
                console.log(
                    "Smart Care service worker registered:",
                    registration.scope
                );

                registration.update();
            })
            .catch((error) => {
                console.warn(
                    "Smart Care service worker registration failed:",
                    error
                );
            });
    });
}