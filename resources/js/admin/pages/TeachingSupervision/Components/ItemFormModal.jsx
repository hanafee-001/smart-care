import AdminFormModal from "@/admin/Components/AdminFormModal";

export default function ItemFormModal({
    isOpen,
    form,
    editing,
    section,
    onClose,
    onSubmit,
}) {
    const formId = "teaching-supervision-item-form";

    return (
        <AdminFormModal
            isOpen={isOpen}
            title={editing ? "แก้ไขรายการประเมิน" : "เพิ่มรายการประเมิน"}
            subtitle={section?.title || "จัดการรายการประเมิน"}
            onClose={onClose}
            maxWidth="max-w-3xl"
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
                <div className="grid grid-cols-1 gap-4 md:grid-cols-[160px_1fr]">
                    <div>
                        <label className="text-sm font-medium text-slate-700">
                            เลขข้อ <span className="text-red-500">*</span>
                        </label>
                        <input
                            value={form.data.item_no}
                            onChange={(event) =>
                                form.setData("item_no", event.target.value)
                            }
                            placeholder="เช่น 1"
                            className={`mt-1 w-full rounded-xl border px-4 py-2 text-sm outline-none ${
                                form.errors.item_no
                                    ? "border-red-300 focus:border-red-500"
                                    : "border-slate-200 focus:border-blue-500"
                            }`}
                        />
                        {form.errors.item_no && (
                            <p className="mt-1 text-xs text-red-600">
                                {form.errors.item_no}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="text-sm font-medium text-slate-700">
                            น้ำหนักคะแนน <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={form.data.weight}
                            onChange={(event) =>
                                form.setData("weight", event.target.value)
                            }
                            className={`mt-1 w-full rounded-xl border px-4 py-2 text-sm outline-none ${
                                form.errors.weight
                                    ? "border-red-300 focus:border-red-500"
                                    : "border-slate-200 focus:border-blue-500"
                            }`}
                        />
                        {form.errors.weight && (
                            <p className="mt-1 text-xs text-red-600">
                                {form.errors.weight}
                            </p>
                        )}
                    </div>
                </div>

                <div>
                    <label className="text-sm font-medium text-slate-700">
                        รายการประเมิน <span className="text-red-500">*</span>
                    </label>
                    <textarea
                        rows={4}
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

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <input
                            type="checkbox"
                            checked={Boolean(form.data.requires_note)}
                            onChange={(event) =>
                                form.setData("requires_note", event.target.checked)
                            }
                            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        ให้กรรมการกรอกข้อความเพิ่มเติมในข้อนี้
                    </label>

                    {form.data.requires_note && (
                        <div className="mt-3">
                            <label className="text-sm font-medium text-slate-700">
                                ชื่อช่องข้อความเพิ่มเติม
                                <span className="text-red-500"> *</span>
                            </label>
                            <input
                                value={form.data.note_label}
                                onChange={(event) =>
                                    form.setData("note_label", event.target.value)
                                }
                                placeholder="เช่น ระบุเทคนิคที่ใช้"
                                className={`mt-1 w-full rounded-xl border bg-white px-4 py-2 text-sm outline-none ${
                                    form.errors.note_label
                                        ? "border-red-300 focus:border-red-500"
                                        : "border-slate-200 focus:border-blue-500"
                                }`}
                            />
                            {form.errors.note_label && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.note_label}
                                </p>
                            )}
                        </div>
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
                    เปิดใช้งานรายการประเมินนี้
                </label>
            </form>
        </AdminFormModal>
    );
}
