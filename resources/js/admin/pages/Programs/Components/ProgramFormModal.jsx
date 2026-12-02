import AdminFormModal from "@/admin/Components/AdminFormModal";
import InputField from "./InputField";

export default function ProgramFormModal({
    isOpen,
    editing,
    data,
    setData,
    errors,
    processing,
    departments = [],
    educationLevels = [],
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    const formId = "program-form";

    return (
        <AdminFormModal
            isOpen={isOpen}
            title={editing ? "แก้ไขข้อมูลสาขาวิชา" : "เพิ่มสาขาวิชา"}
            subtitle="จัดการข้อมูลสาขาวิชา แผนกเจ้าของสาขา และระดับการศึกษา"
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
                        disabled={processing}
                        className="
                            rounded-xl bg-blue-600 px-4 py-3
                            text-sm font-semibold text-white
                            hover:bg-blue-700 disabled:opacity-50 md:py-2
                        "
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
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">
                            แผนก <span className="text-red-500">*</span>
                        </label>

                        <select
                            value={data.department_id || ""}
                            onChange={(e) =>
                                setData("department_id", e.target.value)
                            }
                            className="
                                w-full rounded-xl border border-slate-200
                                px-4 py-3 text-sm outline-none
                                focus:border-blue-500 md:py-2
                            "
                        >
                            <option value="">-- เลือกแผนก --</option>

                            {departments.map((department) => (
                                <option
                                    key={department.id}
                                    value={department.id}
                                >
                                    {department.name_th}
                                    {department.short_name_th
                                        ? ` (${department.short_name_th})`
                                        : ""}
                                </option>
                            ))}
                        </select>

                        {errors.department_id && (
                            <p className="mt-1 text-xs text-red-600">
                                {errors.department_id}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">
                            ระดับการศึกษา
                        </label>

                        <select
                            value={data.education_level_id || ""}
                            onChange={(e) =>
                                setData(
                                    "education_level_id",
                                    e.target.value
                                )
                            }
                            className="
                                w-full rounded-xl border border-slate-200
                                px-4 py-3 text-sm outline-none
                                focus:border-blue-500 md:py-2
                            "
                        >
                            <option value="">
                                -- เลือกระดับการศึกษา --
                            </option>

                            {educationLevels.map((level) => (
                                <option key={level.id} value={level.id}>
                                    {level.short_name_th
                                        ? `${level.short_name_th} - ${level.name_th}`
                                        : level.name_th}
                                </option>
                            ))}
                        </select>

                        {errors.education_level_id && (
                            <p className="mt-1 text-xs text-red-600">
                                {errors.education_level_id}
                            </p>
                        )}
                    </div>

                    <InputField
                        label="รหัสสาขาวิชา"
                        value={data.code}
                        error={errors.code}
                        onChange={(e) => setData("code", e.target.value)}
                        placeholder="เช่น 21910"
                    />

                    <InputField
                        label="ชื่อสาขาวิชาภาษาไทย"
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
                        label="ชื่อสาขาวิชาภาษาอังกฤษ"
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

                    <div className="flex items-center gap-2 pt-1 md:pt-7">
                        <input
                            id="program_is_active"
                            type="checkbox"
                            checked={Boolean(data.is_active)}
                            onChange={(e) =>
                                setData("is_active", e.target.checked)
                            }
                            className="
                                h-4 w-4 rounded border-slate-300
                                text-blue-600 focus:ring-blue-500
                            "
                        />

                        <label
                            htmlFor="program_is_active"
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
                        value={data.description || ""}
                        onChange={(e) =>
                            setData("description", e.target.value)
                        }
                        rows="3"
                        className="
                            w-full rounded-xl border border-slate-200
                            px-4 py-3 text-sm outline-none
                            focus:border-blue-500 md:py-2
                        "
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