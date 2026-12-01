const CACHE_NAME = "smart-care-pwa-v7";

self.addEventListener("install", (event) => {
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter((cacheName) => cacheName !== CACHE_NAME)
                    .map((cacheName) => caches.delete(cacheName))
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener("push", (event) => {
    let payload = {};

    if (event.data) {
        try {
            payload = event.data.json();
        } catch (error) {
            payload = {
                title: "Smart Care",
                body: event.data.text(),
            };
        }
    }

    const title = payload.title || "Smart Care";
    const options = {
        body: payload.body || "คุณมีการแจ้งเตือนใหม่",
        icon: payload.icon || "/app-icons/icon-192x192.png",
        badge: "/noti-badge/badge96iblack.png",
        // tag: payload.tag || "smart-care-notification",
        tag: payload.tag || `smart-care-notification-${Date.now()}`,
        data: {
            url: payload.data?.url || payload.url || "/notifications?status=unread",
        },
    };

    event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    const urlToOpen = new URL(
        event.notification.data?.url || "/notifications?status=unread",
        self.location.origin
    ).href;

    event.waitUntil(
        clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
            for (const client of clientList) {
                if (client.url === urlToOpen && "focus" in client) {
                    return client.focus();
                }
            }

            if (clients.openWindow) {
                return clients.openWindow(urlToOpen);
            }
        })
    );
});

// self.addEventListener("fetch", (event) => {
//     const request = event.request;
//     const url = new URL(request.url);
//
//     if (request.method !== "GET") {
//         return;
//     }
//
//     if (url.pathname.startsWith("/api/")) {
//         return;
//     }
//
//     if (url.pathname.startsWith("/admin/")) {
//         return;
//     }
//
//     event.respondWith(
//         fetch(request).catch(() => {
//             return caches.match(request);
//         })
//     );
// });
