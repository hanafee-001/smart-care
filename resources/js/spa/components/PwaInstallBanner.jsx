import {
    Download,
    MonitorDown,
    MoreVertical,
    Share,
    Smartphone,
    X,
} from "lucide-react";
import usePwaInstallPrompt from "../hooks/usePwaInstallPrompt";

export default function PwaInstallBanner() {
    const {
        canShowBanner,
        deferredPrompt,
        promptStatus,
        device,
        installApp,
        dismissBanner,
        closeThisSession,
    } = usePwaInstallPrompt();

    if (!canShowBanner) {
        return null;
    }

    const isIOS = device.isIOS;
    const isAndroid = device.isAndroid;
    const isMobile = isIOS || isAndroid;
    const isManual = promptStatus === "manual" && !deferredPrompt && !isIOS;
    const canInstallDirectly = !isIOS && !!deferredPrompt;

    const deviceLabel = isAndroid
        ? "Android"
        : isIOS
        ? "iPhone/iPad"
        : "Desktop";

    const DeviceIcon = isMobile ? Smartphone : MonitorDown;

    return (
        <div className="fixed inset-x-0 bottom-0 z-[120] px-3 pb-3 sm:px-4 sm:pb-4 xl:left-80">
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-violet-950/10 to-transparent" />

            <div className="relative mx-auto max-w-4xl overflow-hidden rounded-[1.75rem] border border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-sky-50 shadow-2xl shadow-violet-950/25 backdrop-blur-xl ring-1 ring-white/80">
                <div className="h-1.5 bg-gradient-to-r from-violet-600 via-fuchsia-500 to-sky-400" />

                <div className="relative p-4 sm:p-5">
                    <button
                        type="button"
                        onClick={closeThisSession}
                        className="absolute right-3 top-3 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        aria-label="ปิดแถบติดตั้งแอป"
                    >
                        <X size={18} />
                    </button>

                    <div className="flex items-start gap-3 pr-9 sm:items-center sm:gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-violet-50 shadow-lg shadow-violet-900/15 ring-1 ring-violet-100 sm:h-20 sm:w-20">
                            <img
                                src="/app-icons/icon-384x384.png"
                                alt="Smart Care"
                                className="h-full w-full object-cover"
                            />
                        </div>

                        <div className="min-w-0 flex-1">
                            <h3 className="text-base font-black leading-tight text-slate-900 sm:text-lg">
                                ติดตั้ง Smart Care เป็นแอป
                            </h3>

                            <p className="mt-1.5 text-sm leading-6 text-slate-600">
                                {isIOS
                                    ? "เปิดด้วย Safari แล้วกดปุ่มแชร์ จากนั้นเลือก “เพิ่มไปยังหน้าจอโฮม”"
                                    : canInstallDirectly
                                    ? "เปิดใช้งาน Smart Care ได้สะดวกเหมือนแอปบนมือถือหรือคอมพิวเตอร์ ไม่ต้องพิมพ์เว็บใหม่ทุกครั้ง"
                                    : isManual
                                    ? "หากปุ่มติดตั้งยังไม่แสดง ให้กดไอคอนติดตั้งที่แถบที่อยู่ หรือกดเมนู ⋮ แล้วเลือก “ติดตั้ง Smart Care”"
                                    : "กำลังตรวจสอบสถานะการติดตั้งแอป"}
                            </p>

                            {/* Device badge: ซ่อนไว้ก่อน เผื่อต้องการนำกลับมาใช้ภายหลัง
                            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/75 px-2.5 py-1 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200/80">
                                <DeviceIcon size={13} />
                                {deviceLabel}
                            </div>
                            */}
                        </div>
                    </div>

                    <div className="mx-auto mt-4 grid w-full grid-cols-2 gap-2 sm:max-w-xl">
                        {canInstallDirectly && (
                            <button
                                type="button"
                                onClick={installApp}
                                className="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-2xl bg-violet-600 px-2.5 py-3 text-sm font-black text-white shadow-lg shadow-violet-900/20 transition hover:bg-violet-700 sm:gap-2 sm:px-4 sm:py-2.5"
                            >
                                <Download
                                    size={17}
                                    className="shrink-0"
                                />
                                <span className="whitespace-nowrap">
                                    ติดตั้งแอป
                                </span>
                            </button>
                        )}

                        {isIOS && (
                            <div className="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-2xl bg-sky-50 px-2.5 py-3 text-sm font-bold text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-100 sm:gap-2 sm:px-4 sm:py-2.5">
                                <Share size={17} className="shrink-0" />
                                <span className="whitespace-nowrap">
                                    Safari → Share → Add to Home
                                </span>
                            </div>
                        )}

                        {isManual && (
                            <div className="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-2xl bg-sky-50 px-2.5 py-3 text-sm font-bold text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-100 sm:gap-2 sm:px-4 sm:py-2.5">
                                <MoreVertical size={17} className="shrink-0" />
                                <span className="whitespace-nowrap">
                                    Chrome/Edge → เมนูติดตั้ง
                                </span>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => dismissBanner(1)}
                            className="inline-flex min-w-0 items-center justify-center rounded-2xl bg-emerald-50 px-2.5 py-3 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100 sm:px-4 sm:py-2.5"
                        >
                            <span className="whitespace-nowrap">
                                ไว้ภายหลัง
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}