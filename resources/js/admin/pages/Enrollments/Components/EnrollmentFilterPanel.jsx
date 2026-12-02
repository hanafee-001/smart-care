import {
    CalendarDays as IconTerm,
} from "lucide-react";

import TeacherGroupedSearchableSelect from "@/admin/Components/TeacherGroupedSearchableSelect";

export default function EnrollmentFilterPanel({
    academicTerms = [],
    departments = [],
    selectedTermId,
    selectedTeacherId,
    onTermChange,
    onTeacherChange,
}) {
    const teachers = departments.flatMap((department) =>
        (department.teachers || []).map((teacher) => ({
            ...teacher,
            department: teacher.department || department,
            department_name:
                department.short_name_th ||
                department.name_th ||
                teacher.department_name ||
                "ไม่ระบุแผนก",
        }))
    );

    return (
        <div className="rounded-2xl bg-white p-4 shadow-xl">
            <div className="grid gap-4 md:grid-cols-2">
                <div>
                    <label className="mb-1 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                        <IconTerm size={16} />
                        ภาคเรียน
                    </label>

                    <select
                        value={selectedTermId || ""}
                        onChange={(e) => onTermChange(e.target.value)}
                        className="
                            w-full rounded-xl border border-slate-300
                            px-3 py-3 text-sm outline-none
                            focus:border-blue-500 md:py-2
                        "
                    >
                        <option value="">เลือกภาคเรียน</option>

                        {academicTerms.map((term) => (
                            <option key={term.id} value={term.id}>
                                {term.academic_year?.name_th || "-"} / เทอม{" "}
                                {term.term}
                            </option>
                        ))}
                    </select>
                </div>

                <TeacherGroupedSearchableSelect
                    label="ครูผู้สอน"
                    value={selectedTeacherId}
                    onChange={onTeacherChange}
                    teachers={teachers}
                    placeholder="เลือกครูผู้สอน"
                    searchPlaceholder="ค้นหาชื่อครู / รหัส / แผนก"
                />
            </div>
        </div>
    );
}