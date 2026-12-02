import { AlertTriangle, Send, X } from "lucide-react";

export default function ConfirmSubmitModal({ open, processing, onClose, onConfirm }) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                        <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
                            <AlertTriangle size={22} />
                        </div>
                        <div>
                            <h3 className="text-lg font-black text-slate-800">
                                ยืนยันการส่งข้อมูล
                            </h3>
                            <p className="mt-1 text-sm leading-6 text-slate-500">
                                เมื่อส่งแล้วจะไม่สามารถแก้ไขหรือเปลี่ยนไฟล์ได้
                                จนกว่าผู้ดูแลจะส่งข้อมูลกลับให้แก้ไข
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={processing}
                        className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={processing}
                        className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                    >
                        ยกเลิก
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={processing}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-black text-white hover:bg-violet-700 disabled:opacity-50"
                    >
                        <Send size={17} />
                        {processing ? "กำลังส่ง..." : "ยืนยันส่งข้อมูล"}
                    </button>
                </div>
            </div>
        </div>
    );
}
