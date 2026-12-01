export default function TeacherClassScheduleGridControl({
    academicTermId,
    setAcademicTermId,
    academicTerms = [],
    selectedTerm,
}) {
    return (
        <div className="grid gap-2 md:grid-cols-[minmax(260px,360px)_1fr] md:items-center">
            <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                    ภาคเรียน
                </label>
                <select
                    value={academicTermId || ""}
                    onChange={(e) => setAcademicTermId(e.target.value)}
                    className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500"
                >
                    <option value="">-- เลือกภาคเรียน --</option>
                    {academicTerms.map((term) => (
                        <option key={term.id} value={term.id}>
                            {term.academic_year?.name_th || "-"} / {term.term}
                            {term.is_current ? " · ปัจจุบัน" : ""}
                        </option>
                    ))}
                </select>
            </div>

            <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                {selectedTerm ? (
                    <>
                        ภาคเรียนที่เลือก: <b>{selectedTerm.academic_year?.name_th || "-"}/{selectedTerm.term}</b>
                    </>
                ) : (
                    "ระบบจะเลือกภาคเรียนปัจจุบันให้เป็นค่าเริ่มต้น"
                )}
            </div>
        </div>
    );
}
