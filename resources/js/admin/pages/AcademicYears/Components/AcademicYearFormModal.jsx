import AdminFormModal from "@/admin/Components/AdminFormModal";
import InputField from "./InputField";
import TextAreaField from "./TextAreaField";

export default function AcademicYearFormModal({
    form,
    editing,
    onClose,
    onSubmit,
}) {
    const formId = "academic-year-form";

    return (
        <AdminFormModal
            isOpen={true}
            title={editing ? "แก้ไขปีการศึกษา" : "เพิ่มปีการศึกษา"}
            subtitle="จัดการข้อมูลปีการศึกษา"
            onClose={onClose}
            maxWidth="max-w-3xl"
            footer={
                <div className="grid grid-cols-1 gap-2 md:flex md:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="
                            rounded-xl bg-slate-100 px-4 py-3
                            text-sm font-semibold text-slate-700
                            hover:bg-slate-200 md:py-2
                        "
                    >
                        ยกเลิก
                    </button>

                    <button
                        type="submit"
                        form={formId}
                        disabled={form.processing}
                        className="
                            rounded-xl bg-blue-600 px-4 py-3
                            text-sm font-semibold text-white
                            hover:bg-blue-700 disabled:opacity-50 md:py-2
                        "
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
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <InputField
                        label="ปีการศึกษา"
                        value={form.data.name_th}
                        error={form.errors.name_th}
                        onChange={(e) =>
                            form.setData("name_th", e.target.value)
                        }
                        placeholder="เช่น 2568"
                        required
                    />

                    <InputField
                        label="Academic Year"
                        value={form.data.name_en}
                        error={form.errors.name_en}
                        onChange={(e) =>
                            form.setData("name_en", e.target.value)
                        }
                        placeholder="เช่น 2025"
                    />

                    <div className="flex items-center gap-2 pt-1 md:pt-7">
                        <input
                            id="academic_year_is_active"
                            type="checkbox"
                            checked={Boolean(form.data.is_active)}
                            onChange={(e) =>
                                form.setData("is_active", e.target.checked)
                            }
                            className="
                                h-4 w-4 rounded border-slate-300
                                text-blue-600 focus:ring-blue-500
                            "
                        />

                        <label
                            htmlFor="academic_year_is_active"
                            className="text-sm font-medium text-slate-700"
                        >
                            เปิดใช้งาน
                        </label>
                    </div>
                </div>

                <TextAreaField
                    label="รายละเอียด"
                    value={form.data.description}
                    error={form.errors.description}
                    onChange={(e) =>
                        form.setData("description", e.target.value)
                    }
                />
            </form>
        </AdminFormModal>
    );
}