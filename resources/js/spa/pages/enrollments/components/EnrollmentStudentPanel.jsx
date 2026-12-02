export default function EnrollmentStudentPanel({
    students = [],
    selectedStudentIds = [],
    onToggleStudent,
    onSelectAll,
    onClear,
}) {
    return (
        <div
            id="spa-enrollment-student-panel"
            className="scroll-mt-24 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
        >
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="text-base font-bold text-slate-800">
                        นักเรียน
                    </h3>
                    <p className="text-xs font-semibold text-slate-500">
                        เลือกแล้ว {selectedStudentIds.length} / {students.length} คน
                    </p>
                </div>

                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={onSelectAll}
                        className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
                    >
                        เลือกทั้งหมด
                    </button>

                    <button
                        type="button"
                        onClick={onClear}
                        className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
                    >
                        ล้าง
                    </button>
                </div>
            </div>

            <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
                {students.length === 0 ? (
                    <div className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-sm font-semibold text-slate-500">
                        ไม่พบนักเรียนในกลุ่มนี้
                    </div>
                ) : (
                    students.map((student) => {
                        const checked = selectedStudentIds.includes(student.id);

                        return (
                            <button
                                key={student.id}
                                type="button"
                                onClick={() => onToggleStudent(student.id)}
                                className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${
                                    checked
                                        ? "border-blue-200 bg-blue-50"
                                        : "border-slate-100 bg-white hover:bg-slate-50"
                                }`}
                            >
                                <span
                                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${
                                        checked
                                            ? "border-blue-600 bg-blue-600 text-white"
                                            : "border-slate-300 bg-white text-transparent"
                                    }`}
                                >
                                    ✓
                                </span>

                                <div className="min-w-0 flex-1">
                                    <div className="truncate text-sm font-bold text-slate-800">
                                        {student.student_code} {student.full_name}
                                    </div>

                                    <div className="mt-0.5 text-xs font-semibold text-slate-500">
                                        {student.status_label || "ไม่ระบุสถานะ"}
                                    </div>
                                </div>
                            </button>
                        );
                    })
                )}
            </div>
        </div>
    );
}