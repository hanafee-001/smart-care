import AdminFormModal from "@/admin/Components/AdminFormModal";

export default function SectionFormModal({
    isOpen,
    form,
    editing,
    onClose,
    onSubmit,
}) {
    const formId = "teaching-supervision-section-form";

    return (
        <AdminFormModal
            isOpen={isOpen}
            title={editing ? "แก้ไขหัวข้อแบบประเมิน" : "เพิ่มหัวข้อแบบประเมิน"}
            subtitle="หัวข้อหลักใช้แบ่งรายการประเมินออกเป็นแต่ละด้าน"
            onClose={onClose}
            maxWidth="max-w-2xl"
            footer={
                <div className="grid grid-cols-1 gap-2 sm:flex sm:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200 sm:py-2"
                    >
                        ยกเลิก
                    </button>
                    <button
                        type="submit"
                        form={formId}
                        disabled={form.processing}
                        className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:py-2"
                    >
                        {form.processing ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
                    </button>
                </div>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="space-y-4">
                <div>
                    <label className="text-sm font-medium text-slate-700">
                        ชื่อหัวข้อ <span className="text-red-500">*</span>
                    </label>
                    <input
                        value={form.data.title}
                        onChange={(event) => form.setData("title", event.target.value)}
                        placeholder="เช่น ด้านแผนการจัดการเรียนรู้"
                        className={`mt-1 w-full rounded-xl border px-4 py-2 text-sm outline-none ${
                            form.errors.title
                                ? "border-red-300 focus:border-red-500"
                                : "border-slate-200 focus:border-blue-500"
                        }`}
                    />
                    {form.errors.title && (
                        <p className="mt-1 text-xs text-red-600">
                            {form.errors.title}
                        </p>
                    )}
                </div>

                <div>
                    <label className="text-sm font-medium text-slate-700">
                        รายละเอียด
                    </label>
                    <textarea
                        rows={3}
                        value={form.data.description}
                        onChange={(event) =>
                            form.setData("description", event.target.value)
                        }
                        className={`mt-1 w-full rounded-xl border px-4 py-2 text-sm outline-none ${
                            form.errors.description
                                ? "border-red-300 focus:border-red-500"
                                : "border-slate-200 focus:border-blue-500"
                        }`}
                    />
                    {form.errors.description && (
                        <p className="mt-1 text-xs text-red-600">
                            {form.errors.description}
                        </p>
                    )}
                </div>

                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                        type="checkbox"
                        checked={Boolean(form.data.is_active)}
                        onChange={(event) =>
                            form.setData("is_active", event.target.checked)
                        }
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    เปิดใช้งานหัวข้อนี้
                </label>
            </form>
        </AdminFormModal>
    );
}
