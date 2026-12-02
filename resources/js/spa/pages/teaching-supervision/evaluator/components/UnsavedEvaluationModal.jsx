import { AlertTriangle, LoaderCircle, Save, Trash2, X } from "lucide-react";

export default function UnsavedEvaluationModal({ open, saving, onClose, onDiscard, onSaveAndContinue }) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-[2rem] bg-white p-5 shadow-2xl sm:p-6">
                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700"><AlertTriangle size={23} /></div>
                    <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-black text-slate-800">มีข้อมูลที่ยังไม่ได้บันทึก</h3>
                        <p className="mt-2 text-sm font-semibold leading-7 text-slate-500">บันทึกร่างก่อนเปลี่ยนครู เพื่อป้องกันคะแนนหรือข้อเสนอแนะสูญหาย</p>
                    </div>
                    <button type="button" disabled={saving} onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500"><X size={18} /></button>
                </div>
                <div className="mt-6 grid gap-2 sm:grid-cols-3">
                    <button type="button" disabled={saving} onClick={onClose} className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-600 hover:bg-slate-50">อยู่หน้านี้ต่อ</button>
                    <button type="button" disabled={saving} onClick={onDiscard} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-black text-red-700 hover:bg-red-100"><Trash2 size={17} />ละทิ้ง</button>
                    <button type="button" disabled={saving} onClick={onSaveAndContinue} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-black text-white hover:bg-violet-700 disabled:opacity-50">
                        {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}
                        {saving ? "กำลังบันทึก" : "บันทึกแล้วเปลี่ยน"}
                    </button>
                </div>
            </div>
        </div>
    );
}
