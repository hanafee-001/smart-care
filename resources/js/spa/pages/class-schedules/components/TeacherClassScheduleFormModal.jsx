import { X as CloseIcon } from "lucide-react";
import { createPortal } from "react-dom";
import SearchableSelect from "@/admin/Components/SearchableSelect";
import StudentGroupMultiPicker from "./StudentGroupMultiPicker";
import { SCHOOL_DAY_OPTIONS } from "@/utils/schoolDays";

export default function TeacherClassScheduleFormModal({
    isOpen,
    editing,
    data,
    setData,
    errors,
    processing,
    academicTerms = [],
    studentGroups = [],
    subjects = [],
    teacher,
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    const teacherDepartmentId = teacher?.department_id;

    // แสดงรายวิชาทั้งหมดและเรียงวิชาของแผนกครูขึ้นก่อน
    // ผู้ใช้สามารถพิมพ์ค้นหาด้วยรหัสหรือชื่อวิชาในช่องเดียวได้
    const sortedSubjects = [...subjects].sort((a, b) => {
        const aOwn =
            Number(a.department_id) === Number(teacherDepartmentId);
        const bOwn =
            Number(b.department_id) === Number(teacherDepartmentId);

        if (aOwn !== bOwn) {
            return Number(bOwn) - Number(aOwn);
        }

        return String(a.subject_code || "").localeCompare(
            String(b.subject_code || ""),
            "th"
        );
    });

    return createPortal(
        <div className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/40 px-4 py-4">
            <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="shrink-0 border-b border-slate-100 bg-white p-5">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <h2 className="text-xl font-black text-slate-800">
                                {editing ? "แก้ไขตารางสอน" : "เพิ่มตารางสอน"}
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                ครูผู้สอน: {teacher?.full_name || "บัญชีปัจจุบัน"}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={processing}
                            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-60"
                        >
                            <CloseIcon size={22} />
                        </button>
                    </div>
                </div>

                <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
                    <div className="min-h-0 flex-1 overflow-y-auto p-5">
                        <div className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                <SelectField
                                    label="ภาคเรียน"
                                    value={data.academic_term_id}
                                    onChange={(e) =>
                                        setData("academic_term_id", e.target.value)
                                    }
                                    error={firstError(errors.academic_term_id)}
                                >
                                    <option value="">-- เลือกภาคเรียน --</option>
                                    {academicTerms.map((term) => (
                                        <option key={term.id} value={term.id}>
                                            {term.academic_year?.name_th || "-"} / {term.term}
                                        </option>
                                    ))}
                                </SelectField>

                                <SearchableSelect
                                    label="รายวิชา"
                                    value={data.subject_id}
                                    onChange={(value) =>
                                        setData("subject_id", value)
                                    }
                                    options={sortedSubjects}
                                    error={firstError(errors.subject_id)}
                                    placeholder="-- เลือกรายวิชา --"
                                    searchPlaceholder="พิมพ์ค้นหารหัสวิชา / ชื่อวิชา"
                                    getOptionValue={(subject) => subject.id}
                                    getOptionLabel={(subject) =>
                                        `${subject.subject_code || "-"} - ${subject.name_th || "-"}`
                                    }
                                />

                                <SelectField
                                    label="วันเรียน"
                                    value={data.day_of_week}
                                    onChange={(e) =>
                                        setData("day_of_week", e.target.value)
                                    }
                                    error={firstError(errors.day_of_week)}
                                >
                                    <option value="">-- เลือกวัน --</option>
                                    {SCHOOL_DAY_OPTIONS.map((day) => (
                                        <option key={day.value} value={day.value}>
                                            {day.label}
                                        </option>
                                    ))}
                                </SelectField>

                                <InputField
                                    label="ห้องเรียน"
                                    value={data.room}
                                    onChange={(e) => setData("room", e.target.value)}
                                    error={firstError(errors.room)}
                                    placeholder="เช่น 321, Lab 1"
                                />

                                <InputField
                                    label="คาบเริ่ม"
                                    type="number"
                                    value={data.period_start}
                                    onChange={(e) =>
                                        setData("period_start", e.target.value)
                                    }
                                    error={firstError(errors.period_start)}
                                    min="1"
                                    placeholder="เช่น 1"
                                />

                                <InputField
                                    label="คาบสิ้นสุด"
                                    type="number"
                                    value={data.period_end}
                                    onChange={(e) =>
                                        setData("period_end", e.target.value)
                                    }
                                    error={firstError(errors.period_end)}
                                    min="1"
                                    placeholder="เช่น 4"
                                />

                                <SelectField
                                    label="สถานะ"
                                    value={data.status}
                                    onChange={(e) => setData("status", e.target.value)}
                                    error={firstError(errors.status)}
                                >
                                    <option value="active">ใช้งาน</option>
                                    <option value="inactive">ปิดใช้งาน</option>
                                </SelectField>

                                <SelectField
                                    label="เปิดใช้งาน"
                                    value={data.is_active ? "1" : "0"}
                                    onChange={(e) =>
                                        setData("is_active", e.target.value === "1")
                                    }
                                    error={firstError(errors.is_active)}
                                >
                                    <option value="1">ใช้งาน</option>
                                    <option value="0">ปิดใช้งาน</option>
                                </SelectField>
                            </div>

                            <StudentGroupMultiPicker
                                value={data.student_group_ids || []}
                                onChange={(ids) => setData("student_group_ids", ids)}
                                studentGroups={studentGroups}
                                teacherDepartmentId={teacherDepartmentId}
                                error={firstError(errors.student_group_ids)}
                            />

                            <div>
                                <label className="mb-1 block text-sm font-bold text-slate-700">
                                    หมายเหตุ
                                </label>
                                <textarea
                                    value={data.description || ""}
                                    onChange={(e) =>
                                        setData("description", e.target.value)
                                    }
                                    className="min-h-[90px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                                    placeholder="รายละเอียดเพิ่มเติม"
                                />
                                {firstError(errors.description) && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {firstError(errors.description)}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="shrink-0 border-t border-slate-100 bg-white p-4">
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={processing}
                                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200 disabled:opacity-60"
                            >
                                ยกเลิก
                            </button>

                            <button
                                type="submit"
                                disabled={processing}
                                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                            >
                                {processing
                                    ? "กำลังบันทึก..."
                                    : editing
                                      ? "บันทึกการแก้ไข"
                                      : "บันทึกข้อมูล"}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}

function firstError(error) {
    if (Array.isArray(error)) return error[0];
    return error || "";
}

function InputField({
    label,
    value,
    onChange,
    error,
    type = "text",
    placeholder = "",
    min,
}) {
    return (
        <div>
            <label className="mb-1 block text-sm font-bold text-slate-700">
                {label}
            </label>
            <input
                type={type}
                value={value || ""}
                onChange={onChange}
                placeholder={placeholder}
                min={min}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
}

function SelectField({ label, value, onChange, error, children }) {
    return (
        <div>
            <label className="mb-1 block text-sm font-bold text-slate-700">
                {label}
            </label>
            <select
                value={value || ""}
                onChange={onChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
                {children}
            </select>
            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
}
