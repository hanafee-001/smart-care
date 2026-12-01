import {
    BookOpen as IconSubject,
    CalendarDays as IconSchedule,
    CheckCircle2 as IconSelected,
    GraduationCap as IconGroup,
    UserRound as IconTeacher,
    UsersRound as IconStudents,
} from "lucide-react";
import { getWeekDayLabel } from "@/utils/schoolDays";

const enrollmentStatusLabels = {
    no_students: {
        label: "ไม่พบนักเรียน",
        className: "bg-slate-100 text-slate-600",
        progressClassName: "bg-slate-400",
    },
    not_started: {
        label: "ยังไม่ลงทะเบียน",
        className: "bg-red-50 text-red-700",
        progressClassName: "bg-red-400",
    },
    in_progress: {
        label: "กำลังลงทะเบียน",
        className: "bg-yellow-50 text-yellow-700",
        progressClassName: "bg-yellow-400",
    },
    completed: {
        label: "ลงทะเบียนครบแล้ว",
        className: "bg-green-50 text-green-700",
        progressClassName: "bg-green-500",
    },
};

export default function ScheduleSelector({
    schedules = [],
    selectedScheduleId,
    loading = false,
    onSelectSchedule,
}) {
    const handleSelectSchedule = (scheduleKey) => {
        onSelectSchedule(scheduleKey);

        window.setTimeout(() => {
            const target =
                document.getElementById("enrollment-student-panel") ||
                document.getElementById("enrollment-action-bar");

            target?.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
        }, 150);
    };

    if (loading) {
        return (
            <div className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500 shadow-xl">
                กำลังโหลดรายวิชา...
            </div>
        );
    }

    if (!schedules.length) {
        return (
            <div className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500 shadow-xl">
                ไม่พบรายวิชาจากตารางสอน
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="rounded-2xl bg-white p-4 shadow-xl">
                <h2 className="text-lg font-bold text-slate-800">
                    รายวิชาจากตารางสอน
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                    เลือกชุดเปิดสอนที่ต้องการลงทะเบียน ระบบจะเลื่อนลงไปยังส่วนเลือกนักเรียนให้อัตโนมัติ
                </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
                {schedules.map((schedule) => {
                    const isSelected =
                        String(selectedScheduleId) === String(schedule.key);

                    const status =
                        enrollmentStatusLabels[schedule.enrollment_status] ||
                        enrollmentStatusLabels.not_started;

                    return (
                        <button
                            key={schedule.key}
                            type="button"
                            onClick={() => handleSelectSchedule(schedule.key)}
                            className={`
                                group rounded-2xl border p-4 text-left
                                transition-all md:p-5
                                ${
                                    isSelected
                                        ? "border-blue-500 bg-blue-50 shadow-lg shadow-blue-900/10"
                                        : "border-slate-200 bg-white shadow-sm hover:border-blue-300 hover:shadow-md"
                                }
                            `}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 text-sm font-bold text-blue-600">
                                        <IconSubject
                                            size={16}
                                            className="shrink-0"
                                        />
                                        <span className="truncate">
                                            {schedule.subject?.subject_code ||
                                                "-"}
                                        </span>
                                    </div>

                                    <h3 className="mt-1 line-clamp-2 text-lg font-bold text-slate-800">
                                        {schedule.subject?.name_th || "-"}
                                    </h3>
                                </div>

                                {isSelected && (
                                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                                        <IconSelected size={18} />
                                    </span>
                                )}
                            </div>

                            <div className="mt-3 flex items-start gap-2 text-sm text-slate-500">
                                <IconTeacher
                                    size={16}
                                    className="mt-0.5 shrink-0"
                                />
                                <span className="line-clamp-1">
                                    ครูผู้สอน:{" "}
                                    {schedule.teacher?.full_name || "-"}
                                </span>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}
                                >
                                    {status.label}
                                </span>

                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                                    <IconStudents size={13} />
                                    {schedule.enrolled_students || 0}/
                                    {schedule.total_students || 0} คน
                                </span>

                                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                                    เหลือ {schedule.remaining_students || 0} คน
                                </span>
                            </div>

                            <div className="mt-3">
                                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                    <div
                                        className={`h-full rounded-full ${status.progressClassName}`}
                                        style={{
                                            width: `${
                                                schedule.enrollment_progress ||
                                                0
                                            }%`,
                                        }}
                                    />
                                </div>

                                <div className="mt-1 text-right text-xs text-slate-500">
                                    {schedule.enrollment_progress || 0}%
                                </div>
                            </div>

                            <div className="mt-4 space-y-2">
                                {schedule.schedules?.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600"
                                    >
                                        <IconSchedule
                                            size={15}
                                            className="mt-0.5 shrink-0 text-slate-400"
                                        />

                                        <span>
                                            วัน
                                            {getWeekDayLabel(
                                                item.day_of_week,
                                                item.day_of_week
                                            )}{" "}
                                            / คาบ {item.period_start}-
                                            {item.period_end}
                                            {" / "}
                                            ห้อง {item.room || "-"}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2">
                                {schedule.student_groups?.map((group) => (
                                    <span
                                        key={group.id}
                                        className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700"
                                    >
                                        <IconGroup size={13} />
                                        {group.short_name_th || group.name_th}
                                    </span>
                                ))}
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}