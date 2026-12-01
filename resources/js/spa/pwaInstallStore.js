let deferredPrompt = null;
let listeners = [];

export function setDeferredPrompt(event) {
    deferredPrompt = event;
    listeners.forEach((listener) => listener(deferredPrompt));
}

export function getDeferredPrompt() {
    return deferredPrompt;
}

export function clearDeferredPrompt() {
    deferredPrompt = null;
    listeners.forEach((listener) => listener(deferredPrompt));
}

export function subscribeDeferredPrompt(listener) {
    listeners.push(listener);

    listener(deferredPrompt);

    return () => {
        listeners = listeners.filter((item) => item !== listener);
    };
}