function getCookie(name) {
    const prefix = `${name}=`;
    const cookie = document.cookie
        .split("; ")
        .find((item) => item.startsWith(prefix));

    if (!cookie) return null;

    return decodeURIComponent(cookie.slice(prefix.length));
}

async function ensureCsrfCookie() {
    const response = await fetch("/sanctum/csrf-cookie", {
        method: "GET",
        credentials: "same-origin",
        headers: {
            Accept: "application/json",
            "X-Requested-With": "XMLHttpRequest",
        },
    });

    if (!response.ok) {
        throw new Error("ไม่สามารถเตรียม CSRF token ได้");
    }
}

function firstError(payload) {
    const validation = payload?.errors
        ? Object.values(payload.errors).flat()[0]
        : null;

    return validation || payload?.message || null;
}

export async function csrfJsonRequest(url, options = {}) {
    const method = String(options.method || "GET").toUpperCase();
    const requiresCsrf = !["GET", "HEAD", "OPTIONS"].includes(method);

    if (requiresCsrf && !getCookie("XSRF-TOKEN")) {
        await ensureCsrfCookie();
    }

    const xsrfToken = requiresCsrf ? getCookie("XSRF-TOKEN") : null;

    const response = await fetch(url, {
        ...options,
        credentials: "same-origin",
        headers: {
            Accept: "application/json",
            "X-Requested-With": "XMLHttpRequest",
            ...(options.body instanceof FormData
                ? {}
                : { "Content-Type": "application/json" }),
            ...(xsrfToken ? { "X-XSRF-TOKEN": xsrfToken } : {}),
            ...(options.headers || {}),
        },
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
        const error = new Error(
            firstError(payload) || "เกิดข้อผิดพลาดระหว่างบันทึกข้อมูล"
        );
        error.payload = payload;
        throw error;
    }

    return payload;
}
