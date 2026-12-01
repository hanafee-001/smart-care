import AdminFormModal from "@/admin/Components/AdminFormModal";

export default function TeamFormModal({
    isOpen,
    form,
    editing,
    onClose,
    onSubmit,
}) {
    const formId = "teaching-supervision-team-form";

    return (
        <AdminFormModal
            isOpen={isOpen}
            title={editing ? "แก้ไขชุดคณะกรรมการ" : "เพิ่มชุดคณะกรรมการ"}
            subtitle="กำหนดชื่อและสถานะของชุดคณะกรรมการในรอบนิเทศ"
            onClose={onClose}
            maxWidth="max-w-2xl"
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
                        className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:py-2"
                    >
                        {form.processing
                            ? "กำลังบันทึก..."
                            : editing
                              ? "บันทึกการแก้ไข"
                              : "บันทึกข้อมูล"}
                    </button>
                </div>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="space-y-4">
                <div>
                    <label className="text-sm font-medium text-slate-700">
                        ชื่อชุดคณะกรรมการ
                        <span className="ml-1 text-red-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={form.data.name}
                        onChange={(event) =>
                            form.setData("name", event.target.value)
                        }
                        placeholder="เช่น ชุดที่ 1"
                        className={`mt-1 w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition ${
                            form.errors.name
                                ? "border-red-300 focus:border-red-500"
                                : "border-slate-200 focus:border-blue-500"
                        }`}
                    />
                    {form.errors.name && (
                        <p className="mt-1 text-xs text-red-600">
                            {form.errors.name}
                        </p>
                    )}
                </div>

                <div>
                    <label className="text-sm font-medium text-slate-700">
                        รายละเอียด
                    </label>
                    <textarea
                        rows="4"
                        value={form.data.description}
                        onChange={(event) =>
                            form.setData("description", event.target.value)
                        }
                        placeholder="รายละเอียดหรือขอบเขตความรับผิดชอบของชุด"
                        className={`mt-1 w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition ${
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

                <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <input
                        type="checkbox"
                        checked={Boolean(form.data.is_active)}
                        onChange={(event) =>
                            form.setData("is_active", event.target.checked)
                        }
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>
                        <span className="block text-sm font-semibold text-slate-700">
                            เปิดใช้งานชุดคณะกรรมการ
                        </span>
                        <span className="block text-xs text-slate-500">
                            ชุดที่ปิดใช้งานจะไม่ถูกนำไปใช้ในการจัดสรรครูใหม่
                        </span>
                    </span>
                </label>
            </form>
        </AdminFormModal>
    );
}
