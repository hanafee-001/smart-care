import AdminFormModal from "@/admin/Components/AdminFormModal";
import InputField from "./InputField";

export default function DepartmentFormModal({
    isOpen,
    editing,
    data,
    setData,
    errors,
    processing,
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    const formId = "department-form";

    return (
        <AdminFormModal
            isOpen={isOpen}
            title={editing ? "แก้ไขข้อมูลแผนกวิชา" : "เพิ่มแผนกวิชา"}
            subtitle="จัดการรหัส ชื่อแผนก ข้อมูลติดต่อ และสถานะการใช้งาน"
            onClose={onClose}
            maxWidth="max-w-3xl"
            footer={
                <div className="grid grid-cols-1 gap-2 md:flex md:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200 md:py-2"
                    >
                        ยกเลิก
                    </button>

                    <button
                        type="submit"
                        form={formId}
                        disabled={processing}
                        className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 md:py-2"
                    >
                        {processing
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
                        label="รหัสแผนก"
                        value={data.code}
                        error={errors.code}
                        onChange={(e) => setData("code", e.target.value)}
                        placeholder="เช่น DBT3010"
                        required
                    />

                    <InputField
                        label="เบอร์โทร"
                        value={data.phone}
                        error={errors.phone}
                        onChange={(e) => setData("phone", e.target.value)}
                        placeholder="เช่น 073-xxxxxx"
                    />

                    <InputField
                        label="ชื่อแผนกภาษาไทย"
                        value={data.name_th}
                        error={errors.name_th}
                        onChange={(e) => setData("name_th", e.target.value)}
                        placeholder="เช่น เทคโนโลยีธุรกิจดิจิทัล"
                        required
                    />

                    <InputField
                        label="ชื่อย่อภาษาไทย"
                        value={data.short_name_th}
                        error={errors.short_name_th}
                        onChange={(e) =>
                            setData("short_name_th", e.target.value)
                        }
                        placeholder="เช่น ทธด."
                    />

                    <InputField
                        label="ชื่อแผนกภาษาอังกฤษ"
                        value={data.name_en}
                        error={errors.name_en}
                        onChange={(e) => setData("name_en", e.target.value)}
                        placeholder="Digital Business Technology"
                    />

                    <InputField
                        label="ชื่อย่อภาษาอังกฤษ"
                        value={data.short_name_en}
                        error={errors.short_name_en}
                        onChange={(e) =>
                            setData("short_name_en", e.target.value)
                        }
                        placeholder="DBT"
                    />

                    <InputField
                        label="อีเมล"
                        type="email"
                        value={data.email}
                        error={errors.email}
                        onChange={(e) => setData("email", e.target.value)}
                        placeholder="department@example.com"
                    />

                    <div className="flex items-center gap-2 pt-1 md:pt-7">
                        <input
                            id="department_is_active"
                            type="checkbox"
                            checked={Boolean(data.is_active)}
                            onChange={(e) =>
                                setData("is_active", e.target.checked)
                            }
                            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />

                        <label
                            htmlFor="department_is_active"
                            className="text-sm font-medium text-slate-700"
                        >
                            เปิดใช้งาน
                        </label>
                    </div>
                </div>

                <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                        รายละเอียด
                    </label>

                    <textarea
                        value={data.description}
                        onChange={(e) =>
                            setData("description", e.target.value)
                        }
                        rows="3"
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 md:py-2"
                    />

                    {errors.description && (
                        <p className="mt-1 text-xs text-red-600">
                            {errors.description}
                        </p>
                    )}
                </div>
            </form>
        </AdminFormModal>
    );
}