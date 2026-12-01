import "../bootstrap";
import "../../css/app.css";

import { createInertiaApp } from "@inertiajs/react";
import { createRoot } from "react-dom/client";

// import { route } from "ziggy-js";
// import { Ziggy } from "./ziggy";

// window.Ziggy = Ziggy;
// window.route = route;

createInertiaApp({
    resolve: (name) => {
        const pages = import.meta.glob("./pages/**/*.jsx", {
            eager: true,
        });

        return pages[`./pages/${name}.jsx`];
    },

    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
});