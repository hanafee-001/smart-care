import AdminFormModal from "@/admin/Components/AdminFormModal";

export default function RemoveTeamMemberModal({
    isOpen,
    form,
    team,
    member,
    onClose,
    onSubmit,
}) {
    const formId = "teaching-supervision-remove-member-form";

    return (
        <AdminFormModal
            isOpen={isOpen}
            title="ถอดสมาชิกออกจากชุด"
            subtitle={`${member?.user?.name || "-"} · ${team?.name || "-"}`}
            onClose={onClose}
            maxWidth="max-w-xl"
            footer={
                <div className="grid grid-cols-1 gap-2 sm:flex sm:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={form.processing}
                        className="rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50 sm:py-2"
                    >
                        ยกเลิก
                    </button>
                    <button
                        type="submit"
                        form={formId}
                        disabled={form.processing}
                        className="rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 sm:py-2"
                    >
                        {form.processing ? "กำลังดำเนินการ..." : "ยืนยันการถอดออก"}
                    </button>
                </div>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="space-y-4">
                <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                    ระบบจะเก็บประวัติสมาชิกไว้ ไม่ลบข้อมูลออกจากฐานข้อมูลโดยตรง
                </div>

                <div>
                    <label className="text-sm font-medium text-slate-700">
                        เหตุผลที่ถอดออก
                        <span className="ml-1 text-red-500">*</span>
                    </label>
                    <textarea
                        rows="4"
                        value={form.data.removal_reason}
                        onChange={(event) =>
                            form.setData("removal_reason", event.target.value)
                        }
                        placeholder="เช่น เปลี่ยนแปลงคำสั่งแต่งตั้ง หรือไม่สามารถปฏิบัติหน้าที่ได้"
                        className={`mt-1 w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition ${
                            form.errors.removal_reason
                                ? "border-red-300 focus:border-red-500"
                                : "border-slate-200 focus:border-blue-500"
                        }`}
                    />
                    {form.errors.removal_reason && (
                        <p className="mt-1 text-xs text-red-600">
                            {form.errors.removal_reason}
                        </p>
                    )}
                </div>
            </form>
        </AdminFormModal>
    );
}
