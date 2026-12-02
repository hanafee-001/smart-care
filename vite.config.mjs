import { defineConfig } from "vite";
import laravel from "laravel-vite-plugin";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [
        laravel({
            input: [
                "resources/css/app.css",
                "resources/js/admin/app.jsx",
                "resources/js/app.jsx",
            ],
            refresh: true,
        }),
        react(),
    ],
    server: {
        host: "localhost",
        port: 5173,
        strictPort: true,
        cors: true,
    },
});