import { useMemo } from "react";
import AdminFormModal from "@/admin/Components/AdminFormModal";
import InputField from "./InputField";
import SelectField from "./SelectField";
import AdvisorSelector from "./AdvisorSelector";

export default function GroupFormModal({
    show,
    editing,
    data,
    setData,
    errors,
    processing,
    onClose,
    onSubmit,
    onSubmitContinue,
    departments = [],
    educationLevels = [],
    programs = [],
    academicYears = [],
    teachers = [],
}) {
    const filteredPrograms = useMemo(() => {
        return programs.filter((program) => {
            const matchDepartment =
                !data.department_id ||
                String(program.department_id) === String(data.department_id);

            const matchLevel =
                !data.education_level_id ||
                String(program.education_level_id) ===
                    String(data.education_level_id);

            return matchDepartment && matchLevel;
        });
    }, [programs, data.department_id, data.education_level_id]);

    if (!show) return null;

    const formId = "group-form";

    return (
        <AdminFormModal
            isOpen={show}
            title={editing ? "แก้ไขข้อมูลกลุ่มเรียน" : "เพิ่มกลุ่มเรียน"}
            subtitle="จัดการกลุ่มเรียน ปีที่เข้า สาขาวิชา ห้อง และครูที่ปรึกษา"
            onClose={onClose}
            maxWidth="max-w-5xl"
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

                    {!editing && (
                        <button
                            type="button"
                            onClick={onSubmitContinue}
                            disabled={processing}
                            className="
                                rounded-xl bg-emerald-600 px-4 py-3
                                text-sm font-semibold text-white
                                hover:bg-emerald-700 disabled:opacity-50 md:py-2
                            "
                        >
                            {processing
                                ? "กำลังบันทึก..."
                                : "บันทึกและเพิ่มต่อ"}
                        </button>
                    )}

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
            <form id={formId} onSubmit={onSubmit} className="space-y-5">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <SelectField
                        label="ปีการศึกษาที่เข้า"
                        value={data.entry_academic_year_id}
                        error={errors.entry_academic_year_id}
                        onChange={(e) =>
                            setData(
                                "entry_academic_year_id",
                                e.target.value
                            )
                        }
                        required
                    >
                        <option value="">-- เลือกปีการศึกษาที่เข้า --</option>

                        {academicYears.map((year) => (
                            <option key={year.id} value={year.id}>
                                {year.name_th}
                            </option>
                        ))}
                    </SelectField>

                    <SelectField
                        label="ระดับการศึกษา"
                        value={data.education_level_id}
                        error={errors.education_level_id}
                        onChange={(e) => {
                            setData({
                                ...data,
                                education_level_id: e.target.value,
                                program_id: "",
                            });
                        }}
                        required
                    >
                        <option value="">-- เลือกระดับการศึกษา --</option>

                        {educationLevels.map((level) => (
                            <option key={level.id} value={level.id}>
                                {level.short_name_th
                                    ? `${level.short_name_th} - ${level.name_th}`
                                    : level.name_th}
                            </option>
                        ))}
                    </SelectField>

                    <SelectField
                        label="แผนกวิชา"
                        value={data.department_id}
                        error={errors.department_id}
                        onChange={(e) => {
                            setData({
                                ...data,
                                department_id: e.target.value,
                                program_id: "",
                            });
                        }}
                        required
                    >
                        <option value="">-- เลือกแผนกวิชา --</option>

                        {departments.map((department) => (
                            <option key={department.id} value={department.id}>
                                {department.short_name_th
                                    ? `${department.short_name_th} - ${department.name_th}`
                                    : department.name_th}
                            </option>
                        ))}
                    </SelectField>

                    <SelectField
                        label="สาขาวิชา"
                        value={data.program_id}
                        error={errors.program_id}
                        onChange={(e) => setData("program_id", e.target.value)}
                        required
                    >
                        <option value="">-- เลือกสาขาวิชา --</option>

                        {filteredPrograms.map((program) => (
                            <option key={program.id} value={program.id}>
                                {program.short_name_th
                                    ? `${program.short_name_th} - ${program.name_th}`
                                    : program.name_th}
                            </option>
                        ))}
                    </SelectField>

                    <InputField
                        label="ห้อง"
                        value={data.room}
                        error={errors.room}
                        onChange={(e) => setData("room", e.target.value)}
                        placeholder="เช่น 1"
                        required
                    />

                    <InputField
                        label="รหัสกลุ่มเรียน"
                        value={data.group_code}
                        error={errors.group_code}
                        onChange={(e) =>
                            setData("group_code", e.target.value)
                        }
                        placeholder="เช่น 683191001"
                    />

                    <SelectField
                        label="สถานะกลุ่มเรียน"
                        value={data.status}
                        error={errors.status}
                        onChange={(e) => setData("status", e.target.value)}
                        required
                    >
                        <option value="studying">กำลังเรียน</option>
                        <option value="graduated">สำเร็จการศึกษา</option>
                        <option value="inactive">ปิดใช้งาน</option>
                    </SelectField>

                    <div className="flex items-center gap-2 pt-1 md:pt-7">
                        <input
                            id="group_is_active"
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
                            htmlFor="group_is_active"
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

                <AdvisorSelector
                    teachers={teachers}
                    data={data}
                    setData={setData}
                    errors={errors}
                />
            </form>
        </AdminFormModal>
    );
}