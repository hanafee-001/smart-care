import { useState } from "react";
import { useForm } from "@inertiajs/react";
import { CheckCircle, XCircle, Clock } from "lucide-react";
import AdminFormModal from "../../../../Components/AdminFormModal";
import ConfirmActionModal from "../../../../Components/ConfirmActionModal";
import SourceIcon from "./SourceIcon";
import RestrictedAccessStatus from "./RestrictedAccessStatus";
const base = "/admin/robot/data-sources";
export default function SourceModal({ source, canManage, canApprove, canApproveRestricted, close }) {
    const restricted = source.access === "restricted";
    const supported = !restricted || source.restrictedApprovalSupported;
    const allowed = restricted ? canApproveRestricted : canApprove;
    const approved = restricted ? source.restrictedApproved : source.liveApproved;
    const form = useForm({ requested: source.requested, revision: source.revision });
    const approval = useForm({ approved: !approved, revision: source.revision });
    const [confirmation, setConfirmation] = useState(null);
    const busy = form.processing || approval.processing;
    const canChangeApproval = allowed && supported && source.requested && !form.isDirty && !busy;
    const changeApproval = () => {
        if (canChangeApproval) setConfirmation("approval");
    };
    const confirmAction = () => {
        if (busy) return;
        if (confirmation === "discard") { close(); return; }
        if (confirmation !== "approval" || !canChangeApproval) return;
        approval.put(`${base}/${source.key}/${restricted ? "restricted-approval" : "approval"}`, {
            preserveScroll: true,
            onSuccess: close,
            onError: () => setConfirmation(null),
            onFinish: () => setConfirmation(null),
        });
    };
    const formId = "robot-data-source-form";
    const cancel = () => {
        if (busy) return;
        if (form.isDirty) setConfirmation("discard");
        else close();
    };
    const submit = (event) => {
        event.preventDefault();
        if (!canManage || form.processing || approval.processing || !form.isDirty) return;
        form.put(`${base}/${source.key}`, { preserveScroll: true, onSuccess: close });
    };
    // Show only one modal at a time: AdminFormModal has z-[9999],
    // while the shared ConfirmActionModal uses z-50. Form state stays mounted here.
    if (confirmation) {
        const discard = confirmation === "discard";
        const revoke = !discard && approved;
        return <ConfirmActionModal
            isOpen={true}
            title={discard ? "ละทิ้งการเปลี่ยนแปลง" : `${revoke ? "ถอนการอนุมัติ" : "อนุมัติใช้งาน"}${source.name}`}
            message={discard ? "การตั้งค่าที่ยังไม่ได้บันทึกจะถูกละทิ้ง ต้องการดำเนินการต่อหรือไม่?" : restricted ? (revoke ? "ถอนการอนุมัติแหล่งข้อมูลจำกัดสิทธิ์นี้" : "อนุมัติให้ใช้แหล่งข้อมูลนี้ตามนโยบายที่กำหนด การเข้าถึงขึ้นอยู่กับความพร้อมของบริการและสิทธิ์ของผู้ใช้งาน") : revoke ? "หยุดการเผยแพร่ข้อมูลล่าสุดจากแหล่งนี้ ข้อมูลฉบับที่เผยแพร่แล้วเดิมและยังมีผลจะยังใช้ได้" : "อนุมัติให้เผยแพร่รหัสและชื่อของข้อมูลที่เปิดใช้งานทั้งหมด รวมรายการใหม่ในอนาคต"}
            confirmText={discard ? "ละทิ้งการเปลี่ยนแปลง" : revoke ? "ถอนการอนุมัติ" : "ยืนยันอนุมัติ"}
            confirmColor={discard || revoke ? "red" : "emerald"}
            onClose={() => { if (!busy) setConfirmation(null); }}
            onConfirm={confirmAction}
            processing={busy}
        />;
    }
    return (
        <AdminFormModal
            isOpen={true}
            title={`${canManage ? "ตั้งค่า" : "รายละเอียด"}${source.name}`}
            subtitle="นโยบายแหล่งข้อมูล"
            maxWidth="max-w-lg"
            onClose={cancel}
            footer={
                <div className="flex flex-wrap items-center justify-end gap-2">
                    {allowed && supported && <button
                        type="button"
                        disabled={!canChangeApproval}
                        onClick={changeApproval}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 sm:mr-auto sm:w-auto md:py-2 ${approved ? "border border-red-300 text-red-700 hover:bg-red-50" : "bg-emerald-600 text-white hover:bg-emerald-700"}`}
                    >
                        {approved ? <XCircle size={18} aria-hidden="true" /> : <CheckCircle size={18} aria-hidden="true" />}
                        {approved ? "ถอนการอนุมัติ" : "อนุมัติใช้งาน"}
                    </button>}
                    <button type="button" onClick={cancel} disabled={form.processing || approval.processing} className="rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50 md:py-2">
                        {canManage ? "ยกเลิก" : "ปิด"}
                    </button>
                    {canManage && <button type="submit" form={formId} disabled={form.processing || approval.processing || !form.isDirty} className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 md:py-2">
                        {form.processing ? "กำลังบันทึก..." : "บันทึกการตั้งค่า"}
                    </button>}
                </div>
            }
        >
            <form id={formId} onSubmit={submit} className="space-y-4 text-sm text-slate-700">
                <section className="rounded-xl bg-slate-50 p-4 space-y-2">
                    <div className="flex items-center gap-3">
                        <SourceIcon sourceKey={source.key} />
                        <div><h3 className="font-semibold">ขอบเขตที่เสนอ</h3><p className="text-slate-500">{source.access === "public" ? "สาธารณะ" : "จำกัดสิทธิ์"}</p></div>
                    </div>
                    <p>{source.scope}</p>
                    <p>ข้อมูล: {source.fields.join(" · ")}</p>
                    <p>รูปแบบ: {source.mode === "analytics" ? "ข้อมูลสรุป" : "อ่านข้อมูลล่าสุด"}</p>
                </section>
                <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4">
                    <input type="checkbox" checked={form.data.requested} disabled={!canManage || form.processing || approval.processing} onChange={e => form.setData("requested", e.target.checked)} className="rounded border-slate-300 text-blue-600" />
                    เสนอให้ใช้แหล่งข้อมูลนี้
                </label>
                <p className="text-slate-500">{approved ? (restricted ? "ถอนข้อเสนอเพื่อยกเลิกการอนุมัตินโยบาย" : "ถอนข้อเสนอเพื่อยกเลิกการอ่านข้อมูลล่าสุดได้ทันที") : "การเสนอใช้งานยังไม่อนุญาตให้หุ่นยนต์เข้าถึงข้อมูล"}</p>
                {supported && <section className="rounded-xl border border-slate-200 p-4 space-y-3">
                    <h3 className="font-semibold">{restricted ? "การอนุมัติแหล่งข้อมูล" : "การเผยแพร่ข้อมูลล่าสุด"}</h3>
                    <div className={`flex items-center gap-2 font-medium ${approved ? "text-emerald-700" : "text-amber-700"}`}>
                        {approved ? <CheckCircle size={18} aria-hidden="true" /> : <Clock size={18} aria-hidden="true" />}
                        <span>{approved ? "อนุมัติแล้ว" : "ยังไม่อนุมัติ"}</span>
                    </div>
                    <p className="text-slate-500">{restricted ? "การอนุมัติแหล่งข้อมูลไม่ใช่การให้สิทธิ์เข้าถึงแก่ผู้ใช้งาน" : "เผยแพร่เฉพาะรหัสและชื่อ ข้อมูลฉบับที่เผยแพร่แล้วเดิมยังใช้ได้เมื่อถอนการอนุมัติ"}</p>
                    {allowed && (!source.requested || form.isDirty) && <p className="text-amber-700">บันทึกการตั้งค่าก่อนอนุมัติหรือถอนการอนุมัติ</p>}
                    {!allowed && <p className="text-slate-500">เฉพาะผู้มีสิทธิ์อนุมัติเท่านั้นที่เปลี่ยนสถานะได้</p>}
                </section>}
                {restricted && supported && <section className="rounded-xl border border-slate-200 p-4 space-y-2">
                    <h3 className="font-semibold">นโยบายการเข้าถึง</h3>
                    <p>บุคคลทั่วไป: ไม่อนุญาต</p>
                    <p>ผู้ยืนยันตัวตน: ต้องผ่าน Permission และ Scope ที่กำหนด</p>
                    <div className="border-t border-slate-200 pt-3 space-y-2">
                        <h4 className="font-semibold">การเข้าถึงข้อมูลผ่านหุ่นยนต์</h4>
                        <RestrictedAccessStatus status={source.restrictedAccessStatus} />
                    </div>
                </section>}
                {Object.values(approval.errors).map((error, i) => <p key={`approval-${i}`} role="alert" className="text-red-600">{error}</p>)}
                {Object.values(form.errors).map((error, i) => <p key={i} role="alert" className="text-red-600">{error}</p>)}
            </form>
        </AdminFormModal>
    );
}
