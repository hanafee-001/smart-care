import { CheckCircle2, ListChecks, SkipForward } from "lucide-react";

export default function EvaluationSubmitSuccessModal({ open, hasNext, onClose, onBackToList, onNext }) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-[2rem] bg-white p-6 text-center shadow-2xl">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 size={32} /></div>
                <h3 className="mt-4 text-xl font-black text-slate-800">ส่งผลประเมินเรียบร้อยแล้ว</h3>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">สถานะในหน้ารายชื่อครูจะเปลี่ยนเป็น “ส่งผลแล้ว”</p>
                <div className={`mt-6 grid gap-2 ${hasNext ? "sm:grid-cols-2" : ""}`}>
                    <button type="button" onClick={onBackToList} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 text-sm font-black text-violet-700 hover:bg-violet-100"><ListChecks size={18} />กลับรายชื่อครู</button>
                    {hasNext ? <button type="button" onClick={onNext} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-black text-white hover:bg-violet-700"><SkipForward size={18} />ประเมินคนถัดไป</button> : null}
                </div>
                <button type="button" onClick={onClose} className="mt-3 text-xs font-black text-slate-400 hover:text-slate-600">ปิดหน้าต่าง</button>
            </div>
        </div>
    );
}
