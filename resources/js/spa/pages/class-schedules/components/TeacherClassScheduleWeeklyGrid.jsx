import { Pencil as IconEdit, Trash2 as IconTrash2 } from "lucide-react";
import { SCHOOL_DAY_OPTIONS } from "@/utils/schoolDays";

const days = SCHOOL_DAY_OPTIONS;

const periods = Array.from({ length: 11 }, (_, index) => index + 1);

export default function TeacherClassScheduleWeeklyGrid({
    classSchedules = [],
    selectedTerm,
    onCreate,
    onEdit,
    onDelete,
}) {
    const getTimeLabel = (period) => {
        if (!selectedTerm?.period_start_time) return `คาบ ${period}`;

        const [hour, minute] = selectedTerm.period_start_time
            .substring(0, 5)
            .split(":")
            .map(Number);

        const duration = Number(selectedTerm.period_duration_minutes || 60);
        const startMinutes = hour * 60 + minute + (period - 1) * duration;
        const endMinutes = startMinutes + duration;

        return `${formatTime(startMinutes)} - ${formatTime(endMinutes)}`;
    };

    const getScheduleAt = (day, period) => {
        return classSchedules.find(
            (item) =>
                Number(item.day_of_week) === Number(day) &&
                Number(item.period_start) === Number(period)
        );
    };

    const isCoveredByPrevious = (day, period) => {
        return classSchedules.find(
            (item) =>
                Number(item.day_of_week) === Number(day) &&
                Number(item.period_start) < Number(period) &&
                Number(item.period_end) >= Number(period)
        );
    };

    if (!selectedTerm) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
                กรุณาเลือกภาคเรียนก่อน เพื่อแสดงตารางสอนรายสัปดาห์
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="min-w-[1080px] w-full border-collapse bg-white text-sm">
                <thead>
                    <tr className="bg-slate-50 text-slate-600">
                        <th className="w-28 border border-slate-200 px-3 py-3 text-center">
                            วัน / คาบ
                        </th>
                        {periods.map((period) => (
                            <th key={period} className="border border-slate-200 px-3 py-2 text-center">
                                <div className="font-bold">คาบ {period}</div>
                                <div className="mt-1 text-xs font-normal text-slate-500">
                                    {getTimeLabel(period)}
                                </div>
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {days.map((day) => (
                        <tr key={day.value}>
                            <th className="border border-slate-200 bg-slate-50 px-3 py-4 text-center font-bold text-slate-700">
                                {day.label}
                            </th>

                            {periods.map((period) => {
                                const schedule = getScheduleAt(day.value, period);
                                const covered = isCoveredByPrevious(day.value, period);

                                if (schedule) {
                                    const span =
                                        Number(schedule.period_end) - Number(schedule.period_start) + 1;

                                    return (
                                        <td key={period} colSpan={span} className="border border-slate-200 p-2 align-top">
                                            <div className="min-h-[100px] rounded-2xl bg-blue-50 p-3 shadow-sm ring-1 ring-blue-100">
                                                <div className="font-black text-blue-800">
                                                    {schedule.subject?.subject_code || "-"}
                                                </div>
                                                <div className="mt-1 line-clamp-2 text-sm font-bold text-slate-800">
                                                    {schedule.subject?.name_th || "-"}
                                                </div>

                                                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                                                    {(schedule.student_groups || []).map((group) => (
                                                        <span key={group.id} className="rounded-full bg-white px-2 py-1 font-semibold text-slate-600">
                                                            {group.short_name_th || group.name_th || "-"}
                                                        </span>
                                                    ))}
                                                </div>

                                                <div className="mt-2 text-xs text-slate-500">
                                                    {schedule.period_label || `คาบ ${schedule.period_start}-${schedule.period_end}`}
                                                    {schedule.room ? ` · ห้อง ${schedule.room}` : ""}
                                                </div>

                                                <div className="mt-3 flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => onEdit(schedule)}
                                                        className="inline-flex items-center gap-1 rounded-xl bg-yellow-400 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-yellow-500"
                                                    >
                                                        <IconEdit size={13} />
                                                        แก้ไข
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onDelete(schedule)}
                                                        className="inline-flex items-center gap-1 rounded-xl bg-red-500 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-red-600"
                                                    >
                                                        <IconTrash2 size={13} />
                                                        ลบ
                                                    </button>
                                                </div>
                                            </div>
                                        </td>
                                    );
                                }

                                if (covered) return null;

                                return (
                                    <td key={period} className="border border-slate-200 p-2 text-center align-middle">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onCreate({ day_of_week: day.value, period_start: period })
                                            }
                                            className="flex min-h-[100px] w-full items-center justify-center rounded-2xl border border-dashed border-slate-300 text-xl font-black text-slate-400 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600"
                                        >
                                            +
                                        </button>
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function formatTime(totalMinutes) {
    const hour = Math.floor(totalMinutes / 60);
    const minute = totalMinutes % 60;

    return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
