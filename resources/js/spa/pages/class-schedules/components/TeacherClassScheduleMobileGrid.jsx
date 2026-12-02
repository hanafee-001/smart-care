import { useMemo, useState } from "react";

import {
    CalendarDays as IconCalendarDays,
    Clock as IconClock,
    MapPin as IconRoom,
    Pencil as IconEdit,
    Plus as IconPlus,
    Trash2 as IconTrash,
    Users as IconUsers,
} from "lucide-react";
import { SCHOOL_DAY_OPTIONS } from "@/utils/schoolDays";

const days = SCHOOL_DAY_OPTIONS;

const periods = [1, 2, 3, 4, 5, 6, 7, 8];

export default function TeacherClassScheduleMobileGrid({
    classSchedules = [],
    onCreate,
    onEdit,
    onDelete,
}) {
    const [activeDay, setActiveDay] = useState(1);

    const schedulesByDay = useMemo(() => {
        return classSchedules.filter(
            (item) => Number(item.day_of_week) === Number(activeDay)
        );
    }, [classSchedules, activeDay]);

    const findScheduleByPeriod = (period) => {
        return schedulesByDay.find(
            (item) =>
                Number(item.period_start) <= Number(period) &&
                Number(item.period_end) >= Number(period)
        );
    };

    const activeDayLabel =
        days.find((day) => day.value === activeDay)?.label || "-";

    return (
        <div className="space-y-4 lg:hidden">
            <div className="grid grid-cols-5 gap-2">
                {days.map((day) => {
                    const active = activeDay === day.value;

                    return (
                        <button
                            key={day.value}
                            type="button"
                            onClick={() => setActiveDay(day.value)}
                            className={`
                                flex flex-col items-center justify-center
                                rounded-2xl py-2 text-xs font-black
                                transition

                                ${
                                    active
                                        ? "bg-blue-600 text-white shadow-lg shadow-blue-100"
                                        : "bg-slate-100 text-slate-500"
                                }
                            `}
                        >
                            <span>{day.compact || day.short}</span>

                            <span className="mt-1 text-[10px] opacity-80">
                                {day.label}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-700">
                    <IconCalendarDays size={18} className="text-blue-600" />
                    วัน{activeDayLabel}
                </div>

                <div className="space-y-3">
                    {periods.map((period) => {
                        const schedule = findScheduleByPeriod(period);

                        if (!schedule) {
                            return (
                                <button
                                    key={period}
                                    type="button"
                                    onClick={() =>
                                        onCreate?.({
                                            day_of_week: activeDay,
                                            period_start: period,
                                        })
                                    }
                                    className="flex w-full items-center justify-between rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"
                                >
                                    <div>
                                        <div className="text-sm font-black text-slate-700">
                                            คาบ {period}
                                        </div>
                                        <div className="mt-1 text-xs text-slate-400">
                                            ยังไม่มีตารางสอน
                                        </div>
                                    </div>

                                    <div className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
                                        <IconPlus size={15} />
                                        เพิ่ม
                                    </div>
                                </button>
                            );
                        }

                        const isFirstPeriod =
                            Number(schedule.period_start) === Number(period);

                        if (!isFirstPeriod) {
                            return null;
                        }

                        return (
                            <div
                                key={`${schedule.id}-${period}`}
                                className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="text-xs font-bold text-blue-600">
                                            {schedule.subject?.subject_code ||
                                                "-"}
                                        </div>

                                        <h3 className="mt-1 line-clamp-2 text-base font-black text-slate-800">
                                            {schedule.subject?.name_th || "-"}
                                        </h3>
                                    </div>

                                    <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                                        คาบ {schedule.period_start}
                                        {Number(schedule.period_start) !==
                                            Number(schedule.period_end) &&
                                            `-${schedule.period_end}`}
                                    </span>
                                </div>

                                <div className="mt-3 space-y-2 text-sm text-slate-600">
                                    <div className="flex items-center gap-2">
                                        <IconClock
                                            size={16}
                                            className="text-slate-400"
                                        />
                                        คาบ {schedule.period_start} -{" "}
                                        {schedule.period_end}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <IconRoom
                                            size={16}
                                            className="text-slate-400"
                                        />
                                        ห้อง {schedule.room || "-"}
                                    </div>

                                    <div className="flex items-start gap-2">
                                        <IconUsers
                                            size={16}
                                            className="mt-0.5 text-slate-400"
                                        />

                                        <div className="flex flex-wrap gap-1">
                                            {(schedule.student_groups || [])
                                                .length > 0 ? (
                                                schedule.student_groups.map(
                                                    (group) => (
                                                        <span
                                                            key={group.id}
                                                            className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600"
                                                        >
                                                            {group.short_name_th ||
                                                                group.name_th}
                                                        </span>
                                                    )
                                                )
                                            ) : (
                                                <span>-</span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-4 grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => onEdit?.(schedule)}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-50 px-3 py-2 text-sm font-bold text-yellow-700 hover:bg-yellow-100"
                                    >
                                        <IconEdit size={16} />
                                        แก้ไข
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => onDelete?.(schedule)}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-100"
                                    >
                                        <IconTrash size={16} />
                                        ลบ
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}