import { X as CloseIcon } from "lucide-react";

const colorClasses = {
    red: "bg-red-500 hover:bg-red-600",
    blue: "bg-blue-600 hover:bg-blue-700",
    yellow: "bg-yellow-500 hover:bg-yellow-600",
    emerald: "bg-emerald-600 hover:bg-emerald-700",
};

export default function ConfirmActionModal({
    isOpen,
    title = "ยืนยันการทำรายการ",
    message = "ต้องการดำเนินการต่อหรือไม่?",
    confirmText = "ยืนยัน",
    cancelText = "ยกเลิก",
    confirmColor = "blue",
    onClose,
    onConfirm,
    processing = false,
}) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b px-5 py-4">
                    <h2 className="text-lg font-bold text-slate-800">
                        {title}
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
                    >
                        <CloseIcon size={22} />
                    </button>
                </div>

                <div className="px-5 py-5 text-sm text-slate-600">
                    {message}
                </div>

                <div className="flex justify-end gap-2 border-t px-5 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={processing}
                        className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                    >
                        {cancelText}
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={processing}
                        className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
                            colorClasses[confirmColor] || colorClasses.blue
                        }`}
                    >
                        {processing ? "กำลังดำเนินการ..." : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}