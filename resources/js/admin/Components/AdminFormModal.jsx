import { X as CloseIcon } from "lucide-react";

export default function AdminFormModal({
    isOpen,
    title,
    subtitle,
    children,
    footer,
    onClose,
    maxWidth = "max-w-4xl",
}) {
    if (!isOpen) return null;

    return (
        <div
            className="
                fixed inset-0 z-[9999]
                flex items-center justify-center
                bg-black/40 px-4 py-4
            "
        >
            <div
                className={`
                    flex max-h-[92dvh] w-full ${maxWidth}
                    flex-col overflow-hidden rounded-2xl
                    bg-white shadow-2xl
                `}
            >
                <div className="flex shrink-0 items-start justify-between gap-4 border-b px-5 py-4 md:px-6">
                    <div className="min-w-0">
                        <h2 className="text-xl font-bold text-slate-800">
                            {title}
                        </h2>

                        {subtitle && (
                            <p className="mt-1 text-sm text-slate-500">
                                {subtitle}
                            </p>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="
                            relative z-10 flex h-10 w-10 shrink-0
                            items-center justify-center rounded-full
                            text-slate-400 hover:bg-slate-100 hover:text-slate-700
                        "
                    >
                        <CloseIcon size={26} />
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 md:px-6">
                    {children}
                </div>

                {footer && (
                    <div className="shrink-0 border-t bg-white px-5 py-4 md:px-6">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}