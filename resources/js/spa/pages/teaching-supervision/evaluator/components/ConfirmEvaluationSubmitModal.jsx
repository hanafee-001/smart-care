import { AlertTriangle, Send, X } from "lucide-react";

export default function ConfirmEvaluationSubmitModal({
    open,
    submitting,
    onClose,
    onConfirm,
}) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-[2rem] border border-white/70 bg-white p-5 shadow-2xl sm:p-6">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                            <AlertTriangle size={23} />
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-slate-900">
                                ยืนยันส่งผลประเมิน
                            </h3>
                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                ระบบจะบันทึกคะแนนล่าสุดก่อนส่ง และเมื่อส่งแล้วจะไม่สามารถแก้ไขได้
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 transition hover:bg-slate-200 disabled:opacity-50"
                        aria-label="ปิด"
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className="mt-5 rounded-2xl bg-amber-50 p-4 text-sm font-semibold leading-6 text-amber-900">
                    กรุณาตรวจสอบคะแนนทุกข้อและข้อความประกอบที่แบบประเมินกำหนดให้ครบถ้วน
                </div>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        ยกเลิก
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={submitting}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-black text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Send size={17} />
                        {submitting ? "กำลังส่ง..." : "ยืนยันส่งผล"}
                    </button>
                </div>
            </div>
        </div>
    );
}
