import { CheckCircle2, X } from "lucide-react";

export default function MorningAssemblyMessageModal({
    isOpen,
    title = "แจ้งเตือน",
    message,
    onClose,
}) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-green-100 text-green-600">
                            <CheckCircle2 size={24} />
                        </div>

                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                {title}
                            </h2>

                            <p className="mt-1 text-sm text-slate-600">
                                {message}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="mt-6 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl bg-green-600 px-5 py-2 text-sm font-bold text-white hover:bg-green-700"
                    >
                        ตกลง
                    </button>
                </div>
            </div>
        </div>
    );
}
