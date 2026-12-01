import { useEffect, useState } from "react";
import { BellRing, BellOff, Loader2, Smartphone } from "lucide-react";

function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
        .replace(/-/g, "+")
        .replace(/_/g, "/");

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }

    return outputArray;
}

function getUnsupportedReason() {
    if (!("serviceWorker" in navigator)) {
        return "เบราว์เซอร์นี้ไม่รองรับ Service Worker";
    }

    if (!("PushManager" in window)) {
        return "เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือนบนอุปกรณ์";
    }

    if (!("Notification" in window)) {
        return "เบราว์เซอร์นี้ไม่รองรับ Notification API";
    }

    if (!window.isSecureContext) {
        return "การแจ้งเตือนบนอุปกรณ์ต้องใช้งานผ่าน HTTPS หรือ localhost เท่านั้น";
    }

    return null;
}

export default function PushNotificationToggle({ variant = "icon" }) {
    const [supported, setSupported] = useState(false);
    const [unsupportedReason, setUnsupportedReason] = useState("");
    const [permission, setPermission] = useState("default");
    const [subscribed, setSubscribed] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const reason = getUnsupportedReason();

        if (reason) {
            setSupported(false);
            setUnsupportedReason(reason);
            setLoading(false);
            return;
        }

        setSupported(true);
        setPermission(Notification.permission);

        navigator.serviceWorker.ready
            .then((registration) => registration.pushManager.getSubscription())
            .then((subscription) => {
                setSubscribed(Boolean(subscription));
            })
            .catch((error) => {
                console.warn("Check push subscription failed:", error);
                setUnsupportedReason("ตรวจสอบสถานะการแจ้งเตือนบนอุปกรณ์ไม่สำเร็จ");
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    async function subscribe() {
        if (!supported || loading) {
            if (unsupportedReason) {
                alert(unsupportedReason);
            }

            return;
        }

        try {
            setLoading(true);

            const nextPermission = await Notification.requestPermission();
            setPermission(nextPermission);

            if (nextPermission !== "granted") {
                return;
            }

            const keyResponse = await window.axios.get("/api/push/public-key");
            const publicKey = keyResponse.data.public_key;

            if (!publicKey) {
                throw new Error("VAPID public key is missing.");
            }

            const registration = await navigator.serviceWorker.ready;

            let subscription = await registration.pushManager.getSubscription();

            if (!subscription) {
                subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(publicKey),
                });
            }

            const payload = subscription.toJSON();

            await window.axios.post("/api/push/subscribe", {
                endpoint: payload.endpoint,
                keys: payload.keys,
                contentEncoding: "aesgcm",
            });

            setSubscribed(true);
        } catch (error) {
            console.warn("Subscribe push notification failed:", error);
            alert("เปิดการแจ้งเตือนบนอุปกรณ์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        } finally {
            setLoading(false);
        }
    }

    async function unsubscribe() {
        if (!supported || loading) return;

        try {
            setLoading(true);

            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.getSubscription();

            if (subscription) {
                await window.axios.post("/api/push/unsubscribe", {
                    endpoint: subscription.endpoint,
                });

                await subscription.unsubscribe();
            }

            setSubscribed(false);
        } catch (error) {
            console.warn("Unsubscribe push notification failed:", error);
            alert("ปิดการแจ้งเตือนบนอุปกรณ์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        } finally {
            setLoading(false);
        }
    }

    const isDenied = permission === "denied";
    const disabled = loading || !supported || isDenied;

    const statusText = loading
        ? "กำลังตรวจสอบ"
        : unsupportedReason
        ? "ไม่พร้อมใช้งาน"
        : isDenied
        ? "ถูกบล็อก"
        : subscribed
        ? "เปิดอยู่"
        : "ยังไม่ได้เปิด";

    // const actionText = subscribed ? "ปิดการแจ้งเตือน" : "เปิดการแจ้งเตือน";
    const actionText = subscribed ? "ปิดบนอุปกรณ์นี้" : "เปิดบนอุปกรณ์นี้";

    const title = unsupportedReason
        ? unsupportedReason
        : isDenied
        ? "เบราว์เซอร์บล็อกการแจ้งเตือน ต้องเปิดสิทธิ์จากการตั้งค่าเว็บไซต์"
        : subscribed
        ? "ปิดการแจ้งเตือนบนอุปกรณ์นี้"
        : "เปิดการแจ้งเตือนบนอุปกรณ์นี้";

    const handleClick = subscribed ? unsubscribe : subscribe;

    if (variant === "compact") {
        return (
            <div className="border-b border-slate-100 bg-white px-4 py-3">
                <div className="flex items-center gap-3">
                    <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                            subscribed
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-violet-50 text-violet-600"
                        }`}
                    >
                        {loading ? (
                            <Loader2 size={19} className="animate-spin" />
                        ) : subscribed ? (
                            <BellRing size={19} />
                        ) : (
                            <BellOff size={19} />
                        )}
                    </div>

                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-black text-slate-800">
                                แจ้งเตือนบนอุปกรณ์
                            </p>
                        </div>
                        <p className="mt-0.5 truncate text-xs font-medium text-slate-400">
                            {/* รับแจ้งเตือนแม้ไม่ได้เปิดแอป */}
                            <span
                                className={`shrink-0 rounded-full px-1 py-0.5 text-[11px] font-black ${
                                    subscribed
                                        ? "bg-emerald-50 text-emerald-700"
                                        : isDenied || unsupportedReason
                                        ? "bg-slate-100 text-slate-500"
                                        : "bg-violet-50 text-violet-700"
                                }`}
                            >
                                {statusText}
                            </span>
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleClick}
                        disabled={disabled}
                        title={title}
                        className={`shrink-0 rounded-xl px-3 py-2 text-xs font-black transition ${
                            subscribed
                                ? "bg-rose-50 text-rose-600 hover:bg-rose-100"
                                : "bg-violet-500 text-white hover:bg-violet-600"
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                        {loading ? "..." : actionText}
                    </button>
                </div>
            </div>
        );
    }

    if (variant === "card") {
        return (
            <div className="overflow-hidden rounded-[1.5rem] border border-violet-100 bg-white/90 shadow-lg shadow-violet-950/5">
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="flex items-start gap-3">
                        <div
                            className={`h-12 w-10 shrink-0 items-center pt-1.5 justify-center rounded-2xl ${
                                subscribed
                                    ? "bg-emerald-50 text-emerald-600"
                                    : "bg-violet-50 text-violet-600"
                            }`}
                        >
                            {loading ? (
                                <Loader2 size={40} className="animate-spin" />
                            ) : subscribed ? (
                                <BellRing size={40} />
                            ) : (
                                <Smartphone size={40} />
                            )}
                        </div>

                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-black text-slate-800">
                                    การแจ้งเตือนบนอุปกรณ์นี้
                                </h3>
                                <span
                                    className={`rounded-full px-1 py-1 text-xs font-black  ${
                                        subscribed
                                            ? "bg-emerald-50 text-emerald-700"
                                            : isDenied || unsupportedReason
                                            ? "bg-slate-100 text-slate-500"
                                            : "bg-violet-50 text-violet-700"
                                    }`}
                                >
                                    {statusText}
                                </span>
                            </div>
                            <p className="mt-1 text-sm leading-6 text-slate-500">
                                เปิดไว้เพื่อรับแจ้งเตือนสำคัญ แม้ไม่ได้เปิดแอป Smart Care
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleClick}
                        disabled={disabled}
                        title={title}
                        className={`inline-flex shrink-0 items-center justify-center rounded-2xl px-4 py-2.5 text-sm font-black transition sm:min-w-40 ${
                            subscribed
                                ? "bg-rose-50 text-rose-600 hover:bg-rose-100"
                                : "bg-violet-500 text-white hover:bg-violet-600"
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                        {loading ? "กำลังตรวจสอบ" : actionText}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={handleClick}
            disabled={disabled && !unsupportedReason}
            title={title}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl text-white transition ${
                subscribed
                    ? "bg-emerald-500/80 hover:bg-emerald-500"
                    : supported
                    ? "bg-white/15 hover:bg-white/25"
                    : "bg-slate-400/40"
            } disabled:cursor-not-allowed disabled:opacity-60`}
            aria-label="เปิดหรือปิดการแจ้งเตือนบนอุปกรณ์"
        >
            {loading ? (
                <Loader2 size={21} className="animate-spin" />
            ) : subscribed ? (
                <BellRing size={21} />
            ) : (
                <BellOff size={21} />
            )}
        </button>
    );
}
