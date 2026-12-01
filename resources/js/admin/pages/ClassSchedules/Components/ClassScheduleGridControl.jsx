import SearchableSelect from "@/admin/Components/SearchableSelect";
import TeacherGroupedSearchableSelect from "@/admin/Components/TeacherGroupedSearchableSelect";

export default function ClassScheduleGridControl({
    academicTermId,
    setAcademicTermId,
    teacherId,
    setTeacherId,
    academicTerms = [],
    teachers = [],
    onSubmit,
}) {
    return (
        <form
            onSubmit={onSubmit}
            className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
        >
            <div className="grid gap-4 md:grid-cols-3">
                <SearchableSelect
                    label="ภาคเรียน"
                    value={academicTermId}
                    onChange={setAcademicTermId}
                    options={academicTerms}
                    placeholder="-- เลือกภาคเรียน --"
                    searchPlaceholder="ค้นหาภาคเรียน"
                    getOptionValue={(term) => term.id}
                    getOptionLabel={(term) =>
                        `${term.academic_year?.name_th || "-"} / ${term.term}`
                    }
                />

                <TeacherGroupedSearchableSelect
                    label="ครูผู้สอน"
                    value={teacherId}
                    onChange={setTeacherId}
                    teachers={teachers}
                    placeholder="-- เลือกครูผู้สอน --"
                    searchPlaceholder="ค้นหาชื่อครู / รหัส / แผนก"
                />

                <div className="flex items-end">
                    <button
                        type="submit"
                        className="
                            w-full rounded-xl bg-blue-600 px-4 py-3
                            text-sm font-semibold text-white
                            hover:bg-blue-700 md:py-2
                        "
                    >
                        แสดงตารางสอน
                    </button>
                </div>
            </div>

            <p className="mt-3 text-xs text-slate-500">
                เลือกภาคเรียนและครูผู้สอนก่อน จากนั้นคลิกช่องว่างในตารางเพื่อเพิ่มตารางสอน
            </p>
        </form>
    );
}