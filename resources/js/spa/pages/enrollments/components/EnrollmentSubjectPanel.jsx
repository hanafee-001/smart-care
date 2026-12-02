export default function EnrollmentSubjectPanel({
    classSchedules = [],
    selectedScheduleIds = [],
    onToggleSchedule,
    onSelectAll,
    onClear,
}) {
    function isChecked(schedule) {
        return schedule.schedule_ids.every((id) =>
            selectedScheduleIds.includes(id)
        );
    }

    return (
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="text-base font-bold text-slate-800">
                        รายวิชาในภาคเรียนนี้
                    </h3>
                    <p className="text-xs font-semibold text-slate-500">
                        เลือกแล้ว {selectedScheduleIds.length} รายการตารางสอน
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
                {classSchedules.map((schedule) => {
                    const checked = isChecked(schedule);
                    const isFull =
                        Number(schedule.enrolled_count) >=
                        Number(schedule.total_students);

                    return (
                        <button
                            key={schedule.subject_id}
                            type="button"
                            onClick={() => onToggleSchedule(schedule)}
                            className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition ${
                                checked
                                    ? "border-emerald-200 bg-emerald-50"
                                    : "border-slate-100 bg-white hover:bg-slate-50"
                            }`}
                        >
                            <span
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${
                                    checked
                                        ? "border-emerald-600 bg-emerald-600 text-white"
                                        : "border-slate-300 bg-white text-transparent"
                                }`}
                            >
                                ✓
                            </span>

                            <div className="min-w-0 flex-1">
                                <div className="text-sm font-bold text-slate-800">
                                    {schedule.subject_code} {schedule.subject_name}
                                </div>

                                <div className="mt-1 text-xs font-semibold text-slate-500">
                                    ครูผู้สอน: {schedule.teacher_name || "-"}
                                </div>

                                <div className="mt-2 flex flex-wrap gap-2">
                                    <span
                                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                                            isFull
                                                ? "bg-green-50 text-green-700"
                                                : "bg-yellow-50 text-yellow-700"
                                        }`}
                                    >
                                        {schedule.enrolled_count}/{schedule.total_students} คน
                                    </span>

                                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                                        {schedule.period_label}
                                    </span>
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}