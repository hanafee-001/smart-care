import {
    Pencil as IconEdit,
    Trash2 as IconTrash2,
    Plus as IconPlus,
    BookOpen as IconSubject,
    Users as IconGroup,
    Clock3 as IconPeriod,
    DoorOpen as IconRoom,
    CalendarDays as IconDay,
} from "lucide-react";

import {
    editButtonClass,
    deleteButtonClass,
} from "@/admin/utils/actionButtonClasses";
import { SCHOOL_DAY_OPTIONS } from "@/utils/schoolDays";

const days = SCHOOL_DAY_OPTIONS;

const periods = Array.from({ length: 11 }, (_, i) => i + 1);

export default function ClassScheduleWeeklyGrid({
    classSchedules = { data: [] },
    academicTerms = [],
    selectedAcademicTermId,
    selectedTeacherId,
    onCreate,
    onEdit,
    onDelete,
}) {
    const allItems = classSchedules?.data || [];

    const items = allItems.filter((item) => {
        return (
            Number(item.academic_term_id) === Number(selectedAcademicTermId) &&
            Number(item.teacher_id) === Number(selectedTeacherId)
        );
    });

    const selectedTerm = academicTerms.find(
        (term) => Number(term.id) === Number(selectedAcademicTermId)
    );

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
        return items.find(
            (item) =>
                Number(item.day_of_week) === Number(day) &&
                Number(item.period_start) === Number(period)
        );
    };

    const isCoveredByPrevious = (day, period) => {
        return items.find(
            (item) =>
                Number(item.day_of_week) === Number(day) &&
                Number(item.period_start) < Number(period) &&
                Number(item.period_end) >= Number(period)
        );
    };

    const getDaySchedules = (day) => {
        return items
            .filter((item) => Number(item.day_of_week) === Number(day))
            .sort(
                (a, b) => Number(a.period_start) - Number(b.period_start)
            );
    };

    const getAvailablePeriods = (day) => {
        return periods.filter((period) => {
            return !getScheduleAt(day, period) && !isCoveredByPrevious(day, period);
        });
    };

    if (!selectedAcademicTermId || !selectedTeacherId) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
                กรุณาเลือกภาคเรียนและครูผู้สอนก่อน เพื่อแสดงตารางสอนรายสัปดาห์
            </div>
        );
    }

    return (
        <>
            {/* Mobile Weekly Cards */}
            <div className="space-y-4 md:hidden">
                {days.map((day) => {
                    const daySchedules = getDaySchedules(day.value);
                    const availablePeriods = getAvailablePeriods(day.value);

                    return (
                        <section
                            key={day.value}
                            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                        >
                            <div className="mb-3 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                        <IconDay size={21} />
                                    </span>

                                    <div>
                                        <h3 className="text-base font-bold text-slate-800">
                                            วัน{day.label}
                                        </h3>

                                        <p className="text-xs font-semibold text-slate-500">
                                            {daySchedules.length} รายการสอน
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                {daySchedules.length > 0 ? (
                                    daySchedules.map((schedule) => (
                                        <ScheduleCard
                                            key={schedule.id}
                                            schedule={schedule}
                                            onEdit={onEdit}
                                            onDelete={onDelete}
                                        />
                                    ))
                                ) : (
                                    <div className="rounded-xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-400">
                                        ยังไม่มีตารางสอนในวันนี้
                                    </div>
                                )}
                            </div>

                            <div className="mt-4">
                                <div className="mb-2 text-xs font-bold text-slate-500">
                                    เพิ่มตารางสอนตามคาบ
                                </div>

                                <div className="grid grid-cols-4 gap-2">
                                    {availablePeriods.map((period) => (
                                        <button
                                            key={period}
                                            type="button"
                                            onClick={() =>
                                                onCreate({
                                                    day_of_week: day.value,
                                                    period_start: period,
                                                })
                                            }
                                            className="
                                                inline-flex items-center justify-center gap-1
                                                rounded-xl border border-dashed border-slate-300
                                                bg-slate-50 px-2 py-2 text-xs font-bold
                                                text-slate-500 hover:border-blue-400
                                                hover:bg-blue-50 hover:text-blue-700
                                            "
                                        >
                                            <IconPlus size={13} />
                                            คาบ {period}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </section>
                    );
                })}
            </div>

            {/* Desktop Weekly Grid */}
            <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 md:block">
                <table className="w-full min-w-[1100px] border-collapse bg-white text-sm">
                    <thead>
                        <tr className="bg-slate-50 text-slate-600">
                            <th className="w-28 border border-slate-200 px-3 py-3 text-center">
                                วัน / คาบ
                            </th>

                            {periods.map((period) => (
                                <th
                                    key={period}
                                    className="border border-slate-200 px-3 py-2 text-center"
                                >
                                    <div className="font-semibold">
                                        คาบ {period}
                                    </div>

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
                                <th className="border border-slate-200 bg-slate-50 px-3 py-4 text-center font-semibold text-slate-700">
                                    {day.label}
                                </th>

                                {periods.map((period) => {
                                    const schedule = getScheduleAt(
                                        day.value,
                                        period
                                    );

                                    const covered = isCoveredByPrevious(
                                        day.value,
                                        period
                                    );

                                    if (schedule) {
                                        const span =
                                            Number(schedule.period_end) -
                                                Number(schedule.period_start) +
                                            1;

                                        return (
                                            <td
                                                key={period}
                                                colSpan={span}
                                                className="border border-slate-200 p-2 align-top"
                                            >
                                                <div className="min-h-[100px] rounded-xl bg-blue-50 p-2 pl-3">
                                                    <div className="font-bold text-blue-800">
                                                        {schedule.subject
                                                            ?.subject_code ||
                                                            "-"}
                                                    </div>

                                                    <div className="mt-1 text-sm font-semibold text-slate-800">
                                                        {schedule.subject
                                                            ?.name_th || "-"}
                                                    </div>

                                                    <div className="mt-1 text-xs text-slate-600">
                                                        {formatGroups(schedule)}
                                                    </div>

                                                    <div className="mt-1 text-xs text-slate-500">
                                                        {schedule.period_label}
                                                    </div>

                                                    {schedule.room && (
                                                        <div className="mt-1 text-xs text-slate-500">
                                                            ห้อง{" "}
                                                            {schedule.room}
                                                        </div>
                                                    )}

                                                    <div className="mt-2 flex gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                onEdit(schedule)
                                                            }
                                                            className={`${editButtonClass} px-2 py-1`}
                                                        >
                                                            <IconEdit
                                                                size={13}
                                                            />
                                                            แก้ไข
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                onDelete(
                                                                    schedule
                                                                )
                                                            }
                                                            className={`${deleteButtonClass} px-2 py-1`}
                                                        >
                                                            <IconTrash2
                                                                size={13}
                                                            />
                                                            ลบ
                                                        </button>
                                                    </div>
                                                </div>
                                            </td>
                                        );
                                    }

                                    if (covered) {
                                        return null;
                                    }

                                    return (
                                        <td
                                            key={period}
                                            className="border border-slate-200 p-2 text-center align-middle"
                                        >
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onCreate({
                                                        day_of_week: day.value,
                                                        period_start: period,
                                                    })
                                                }
                                                className="
                                                    flex min-h-[100px] w-full
                                                    items-center justify-center
                                                    rounded-xl border border-dashed
                                                    border-slate-300 text-xl
                                                    font-bold text-slate-400
                                                    hover:border-blue-400
                                                    hover:bg-blue-50
                                                    hover:text-blue-600
                                                "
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
        </>
    );
}

function ScheduleCard({ schedule, onEdit, onDelete }) {
    return (
        <article className="rounded-2xl border border-blue-100 bg-blue-50 p-3">
            <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm">
                    <IconSubject size={23} />
                </div>

                <div className="min-w-0 flex-1">
                    <h4 className="line-clamp-2 text-sm font-bold text-slate-800">
                        {schedule.subject?.name_th || "-"}
                    </h4>

                    <p className="mt-0.5 text-xs font-semibold text-blue-700">
                        {schedule.subject?.subject_code || "-"}
                    </p>

                    <div className="mt-2 grid gap-1.5 text-xs text-slate-600">
                        <InfoLine
                            icon={<IconGroup size={14} />}
                            label="กลุ่ม"
                            value={formatGroups(schedule)}
                        />

                        <InfoLine
                            icon={<IconPeriod size={14} />}
                            label="คาบ"
                            value={schedule.period_label}
                        />

                        <InfoLine
                            icon={<IconRoom size={14} />}
                            label="ห้อง"
                            value={schedule.room}
                        />
                    </div>
                </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                    type="button"
                    onClick={() => onEdit(schedule)}
                    className={`${editButtonClass} justify-center`}
                >
                    <IconEdit size={14} />
                    แก้ไข
                </button>

                <button
                    type="button"
                    onClick={() => onDelete(schedule)}
                    className={`${deleteButtonClass} justify-center`}
                >
                    <IconTrash2 size={14} />
                    ลบ
                </button>
            </div>
        </article>
    );
}

function formatGroups(item) {
    if (item.student_groups?.length > 0) {
        return item.student_groups
            .map((group) => group.short_name_th || group.name_th || "-")
            .join(", ");
    }

    return item.student_group?.short_name_th || item.student_group?.name_th || "-";
}

function InfoLine({ icon = null, label, value }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <div className="flex shrink-0 items-center gap-1.5 font-semibold text-slate-500">
                {icon}
                <span>{label}</span>
            </div>

            <div className="min-w-0 truncate text-right text-slate-700">
                {value || "-"}
            </div>
        </div>
    );
}

function formatTime(totalMinutes) {
    const hour = Math.floor(totalMinutes / 60);
    const minute = totalMinutes % 60;

    return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}