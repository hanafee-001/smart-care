import { router } from "@inertiajs/react";
import {
    BookOpen,
    CalendarDays,
    GraduationCap,
    UserRound,
} from "lucide-react";
import { getWeekDayLabel } from "@/utils/schoolDays";

export default function EnrollmentOfferingCard({
    offering,
    enrollmentTypes = [],
    enrollmentStatuses = [],
}) {
    const defaultType = enrollmentTypes?.[0]?.id || "";
    const defaultStatus = enrollmentStatuses?.[0]?.id || "";

    const enrollAll = () => {
        router.post(
            route("admin.enrollments.bulk-store"),
            {
                class_schedule_ids: offering.class_schedule_ids,
                enrollment_type_id: defaultType,
                enrollment_status_id: defaultStatus,
            },
            {
                preserveScroll: true,
            }
        );
    };

    return (
        <div className="rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
                        <BookOpen size={16} />
                        {offering.subject?.subject_code || "-"}
                    </div>

                    <h3 className="mt-1 text-lg font-bold text-slate-800">
                        {offering.subject?.name_th || "-"}
                    </h3>

                    <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                        <UserRound size={16} />
                        ครูผู้สอน: {offering.teacher?.full_name || "-"}
                    </div>
                </div>

                <div className="flex flex-col items-start gap-2 md:items-end">
                    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                        ลงทะเบียนแล้ว {offering.enrolled_count || 0} คน
                    </span>

                    <button
                        type="button"
                        onClick={enrollAll}
                        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        ลงทะเบียนทั้งชุด
                    </button>
                </div>
            </div>

            <div className="mt-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <GraduationCap size={16} />
                    กลุ่มเรียน
                </div>

                <div className="mt-2 flex flex-wrap gap-2">
                    {offering.student_groups?.map((group) => (
                        <span
                            key={group.id}
                            className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700"
                        >
                            {group.short_name_th || group.name_th}
                        </span>
                    ))}
                </div>
            </div>

            <div className="mt-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <CalendarDays size={16} />
                    เวลาเรียน
                </div>

                <div className="mt-2 grid gap-2 md:grid-cols-2">
                    {offering.schedules?.map((schedule) => (
                        <div
                            key={schedule.id}
                            className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600"
                        >
                            วัน{getWeekDayLabel(schedule.day_of_week, schedule.day_of_week)}{" "}
                            / คาบ {schedule.period_start}-{schedule.period_end}
                            {schedule.room ? ` / ห้อง ${schedule.room}` : ""}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}