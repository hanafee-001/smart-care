import { useEffect, useId, useRef } from "react";
import { X as CloseIcon } from "lucide-react";

// Mount only while open. Native modal dialog provides top-layer, inert
// background and keyboard focus containment in supported modern browsers.
export default function DetailDrawer({ title, subtitle, children, footer, onClose, headerTheme = "light", headerLeading }) {
    const dialogRef = useRef(null);
    const closeRef = useRef(null);
    const panelRef = useRef(null);
    const titleId = useId();
    const subtitleId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        dialog.showModal();
        document.body.style.overflow = "hidden";
        closeRef.current?.focus();
        const animation = !window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? panelRef.current?.animate?.(
                [{ transform: "translateX(100%)" }, { transform: "translateX(0)" }],
                { duration: 220, easing: "ease-out" }
            ) : null;
        return () => {
            animation?.cancel();
            if (dialog.open) dialog.close();
            document.body.style.overflow = previousOverflow;
            if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
                previousFocus.focus({ preventScroll: true });
            }
        };
    }, []);

    const darkHeader = headerTheme === "navy";

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-describedby={subtitle ? subtitleId : undefined}
            aria-modal="true"
            onCancel={event => { event.preventDefault(); onClose(); }}
            onClick={event => { if (event.target === event.currentTarget) onClose(); }}
            style={{ position: "fixed", inset: "0 0 0 auto", margin: 0,
                height: "auto", maxHeight: "none", boxSizing: "border-box",
                padding: 0, border: 0, overflow: "hidden" }}
            className="w-full max-w-full bg-transparent backdrop:bg-black/40 sm:w-[720px]"
        >
            <div ref={panelRef} className="absolute inset-0 flex min-h-0 flex-col overflow-hidden bg-white text-slate-800 shadow-2xl">
                <header className={`flex shrink-0 items-center gap-4 border-b px-5 py-4 sm:px-6 ${darkHeader ? "border-blue-900 bg-[#173b70] text-white" : "border-slate-200"}`}>
                    {headerLeading && <div className="shrink-0">{headerLeading}</div>}
                    <div className="min-w-0 flex-1">
                        <h2 id={titleId} className="break-words text-xl font-bold">{title}</h2>
                        {subtitle && <p id={subtitleId} className={`mt-1 break-words text-sm ${darkHeader ? "text-blue-100" : "text-slate-500"}`}>{subtitle}</p>}
                    </div>
                    <button ref={closeRef} type="button" aria-label="ปิดรายละเอียด" onClick={onClose} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${darkHeader ? "text-white hover:bg-white/15 focus-visible:outline-white" : "text-slate-500 hover:bg-slate-100 focus-visible:outline-blue-600"}`}>
                        <CloseIcon size={24} aria-hidden="true" />
                    </button>
                </header>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
                    {children}
                </div>
                <footer style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom, 0px))" }} className="shrink-0 border-t border-slate-200 bg-white px-5 pt-4 sm:px-6">
                    {footer || <button type="button" onClick={onClose} className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 sm:w-auto">ปิดรายละเอียด</button>}
                </footer>
            </div>
        </dialog>
    );
}
