import {
    Search as IconSearch,
    RotateCcw as IconReset,
} from "lucide-react";

import SearchableSelect from "@/admin/Components/SearchableSelect";
import TeacherGroupedSearchableSelect from "@/admin/Components/TeacherGroupedSearchableSelect";
import { WEEK_DAY_OPTIONS } from "@/utils/schoolDays";

export default function ClassScheduleSearch({
    search,
    setSearch,
    academicTermId,
    setAcademicTermId,
    studentGroupId,
    setStudentGroupId,
    teacherId,
    setTeacherId,
    dayOfWeek,
    setDayOfWeek,
    academicTerms = [],
    studentGroups = [],
    teachers = [],
    onSubmit,
    onReset,
}) {
    return (
        <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-5">
                <div className="md:col-span-2">
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                        ค้นหา
                    </label>

                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="ค้นหาวิชา / รหัสวิชา / ครู / กลุ่มเรียน"
                        className="
                            w-full rounded-xl border border-slate-300
                            px-3 py-3 text-sm outline-none
                            focus:border-blue-500 md:py-2
                        "
                    />
                </div>

                <SearchableSelect
                    label="ภาคเรียน"
                    value={academicTermId}
                    onChange={setAcademicTermId}
                    options={academicTerms}
                    placeholder="ทั้งหมด"
                    searchPlaceholder="ค้นหาภาคเรียน"
                    getOptionValue={(term) => term.id}
                    getOptionLabel={(term) =>
                        `${term.academic_year?.name_th || "-"} / ${term.term}`
                    }
                />

                <SearchableSelect
                    label="กลุ่มเรียน"
                    value={studentGroupId}
                    onChange={setStudentGroupId}
                    options={studentGroups}
                    placeholder="ทั้งหมด"
                    searchPlaceholder="ค้นหากลุ่มเรียน"
                    getOptionValue={(group) => group.id}
                    getOptionLabel={(group) =>
                        group.short_name_th || group.name_th || "-"
                    }
                />

                <TeacherGroupedSearchableSelect
                    label="ครูผู้สอน"
                    value={teacherId}
                    onChange={setTeacherId}
                    teachers={teachers}
                    placeholder="ทั้งหมด"
                    searchPlaceholder="ค้นหาชื่อครู / รหัส / แผนก"
                />

                <SelectBox
                    label="วันเรียน"
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(e.target.value)}
                >
                    <option value="">ทั้งหมด</option>
                    {WEEK_DAY_OPTIONS.map((day) => (
                        <option key={day.value} value={day.value}>
                            {day.label}
                        </option>
                    ))}
                </SelectBox>
            </div>

            <div className="grid grid-cols-2 gap-2 md:flex md:justify-end">
                <button
                    type="button"
                    onClick={onReset}
                    className="
                        inline-flex items-center justify-center gap-2
                        rounded-xl bg-slate-100 px-4 py-3
                        text-sm font-semibold text-slate-600
                        hover:bg-slate-200 md:py-2
                    "
                >
                    <IconReset size={16} />
                    ล้างค่า
                </button>

                <button
                    type="submit"
                    className="
                        inline-flex items-center justify-center gap-2
                        rounded-xl bg-blue-600 px-4 py-3
                        text-sm font-semibold text-white
                        hover:bg-blue-700 md:py-2
                    "
                >
                    <IconSearch size={16} />
                    ค้นหา
                </button>
            </div>
        </form>
    );
}

function SelectBox({ label, value, onChange, children }) {
    return (
        <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
                {label}
            </label>

            <select
                value={value || ""}
                onChange={onChange}
                className="
                    w-full rounded-xl border border-slate-300
                    px-3 py-3 text-sm outline-none
                    focus:border-blue-500 md:py-2
                "
            >
                {children}
            </select>
        </div>
    );
}