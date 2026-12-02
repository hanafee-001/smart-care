import { X as CloseIcon } from "lucide-react";

export default function ConfirmActionModal({
    isOpen,
    title,
    message,
    processing,
    onClose,
    onConfirm,
}) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
                <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-black text-slate-800">{title}</h2>
                        <p className="mt-2 text-sm text-slate-600">{message}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
                    >
                        <CloseIcon size={20} />
                    </button>
                </div>

                <div className="mt-5 flex justify-end gap-2 border-t pt-4">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={processing}
                        className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200 disabled:opacity-60"
                    >
                        ยกเลิก
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={processing}
                        className="rounded-xl bg-red-500 px-4 py-2 text-sm font-bold text-white hover:bg-red-600 disabled:opacity-60"
                    >
                        {processing ? "กำลังดำเนินการ..." : "ยืนยัน"}
                    </button>
                </div>
            </div>
        </div>
    );
}
