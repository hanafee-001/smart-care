import {
    getSchedulePeriodLabel,
    getScheduleTimeLabel,
} from "../helpers/attendanceSchedule";

const getStatusLabel = (status) => {
    if (status === "draft") return "กำลังเช็คชื่อ";
    if (status === "submitted") return "ส่งผลแล้ว";
    if (status === "locked") return "ล็อกแล้ว";

    return "ยังไม่เช็คชื่อ";
};

const getStatusClass = (status) => {
    if (status === "draft") return "bg-blue-100 text-blue-600";
    if (status === "submitted") return "bg-green-100 text-emerald-600";
    if (status === "locked") return "bg-green-100 text-emerald-800";

    return "bg-slate-100 text-slate-500";
};

export default function AttendanceScheduleDetail({
    schedule,
    selectedGroup,
    onSelectGroup,
    isSelectedDateToday = false,
}) {
    if (!schedule) {
        return (
            <div className="bg-white p-5 text-sm font-semibold text-slate-500 text-center">
                {isSelectedDateToday
                    ? "หมดช่วงคาบสอนสำหรับวันนี้แล้ว"
                    : "ไม่พบคาบสอนสำหรับวันที่เลือก"}
            </div>
        );
    }

    const groups = schedule.student_groups || schedule.groups || [];
    const status = schedule.attendance_status;

    return (
        <div className="p-4">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">
                        {schedule.subject?.name_th ||
                            schedule.subject_name ||
                            "-"}
                    </h2>

                    <div className="mt-1 text-sm font-semibold text-slate-500">
                        {schedule.subject?.subject_code ||
                            schedule.subject_code ||
                            "ไม่ระบุรหัสวิชา"}
                    </div>
                </div>

                <span
                    className={[
                        "shrink-0 rounded-full px-3 py-1 text-xs font-bold",
                        getStatusClass(status),
                    ].join(" ")}
                >
                    {getStatusLabel(status)}
                </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-2 text-sm text-slate-600">
                <span className="rounded-full bg-slate-100 px-3 py-1">
                    {getSchedulePeriodLabel(schedule)}
                </span>

                {getScheduleTimeLabel(schedule) && (
                    <span className="rounded-full bg-slate-100 px-3 py-1">
                        {getScheduleTimeLabel(schedule)}
                    </span>
                )}

                {schedule.room && (
                    <span className="rounded-full bg-slate-100 px-3 py-1">
                        ห้อง {schedule.room}
                    </span>
                )}
            </div>

            {groups.length > 0 && (
                <div className="mt-2">
                    {/* <div className="mb-2 text-xs font-bold text-slate-500">
                        กลุ่มเรียน
                    </div> */}

                    <div className="flex flex-wrap gap-2">
                        {groups.map((group) => {
                            const active =
                                Number(selectedGroup?.id) === Number(group.id);

                            return (
                                <button
                                    key={group.id}
                                    type="button"
                                    onClick={() => onSelectGroup(group)}
                                    className={[
                                        "rounded-full px-3 py-1.5 text-xs font-bold transition",
                                        active
                                            ? "bg-blue-600 text-white"
                                            : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                                    ].join(" ")}
                                >
                                    {group.short_name_th || group.name_th}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}