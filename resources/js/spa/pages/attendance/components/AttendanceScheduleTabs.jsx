import { getSchedulePeriodLabel } from "../helpers/attendanceSchedule";

const getStatusLabel = (status) => {
    if (status === "draft") return "กำลังเช็ค";
    if (status === "submitted") return "ส่งแล้ว";
    if (status === "locked") return "ล็อกแล้ว";

    return "ยังไม่เช็ค";
};

const getStatusClass = (status) => {
    if (status === "draft") return "bg-amber-100 text-amber-700";
    if (status === "submitted") return "bg-green-100 text-green-700";
    if (status === "locked") return "bg-slate-200 text-slate-600";

    return "bg-slate-100 text-slate-500";
};

export default function AttendanceScheduleTabs({
    schedules = [],
    activeIndex,
    onChange,
}) {
    if (schedules.length === 0) return null;

    const count = schedules.length;
    const gridClass =
        count === 1
            ? "grid-cols-1"
            : count === 2
              ? "grid-cols-2 sm:grid-cols-2"
              : count === 3
                ? "grid-cols-3 sm:grid-cols-3"
                : "grid-cols-4 sm:grid-cols-4 xl:grid-cols-4";

    return (
        <div className="p-1">
            {/* rounded-[1.5rem] border border-violet-200 bg-white */}
            <div className={`grid gap-2 ${gridClass}`}>
                {schedules.map((schedule, index) => {
                    const active = activeIndex === index;
                    const status = schedule.attendance_status;

                    const isDraft = status === "draft";
                    const isSubmitted = status === "submitted";
                    const isLocked = status === "locked";

                    // const buttonClass = 
                    //     active
                    //         ? isLocked
                    //             ? "scale-[1.01] border-emerald-700 bg-emerald-800 text-white shadow-xl shadow-emerald-900/20"
                    //             : isSubmitted
                    //             ? "scale-[1.01] border-emerald-500 bg-emerald-600 text-white shadow-xl shadow-emerald-900/20"
                    //             : isDraft
                    //             ? "scale-[1.01] border-blue-500 bg-blue-600 text-white shadow-xl shadow-blue-900/20"
                    //             : "border-slate-200 bg-slate-100 text-slate-600 shadow-sm"
                    //         : isLocked
                    //     ? "border-emerald-300 bg-emerald-50 text-emerald-800 shadow-sm hover:border-emerald-400 hover:bg-emerald-50"
                    //     : isSubmitted
                    //     ? "border-emerald-100 bg-emerald-50 text-emerald-600 shadow-sm hover:border-emerald-200 hover:bg-emerald-50"
                    //     : isDraft
                    //     ? "border-blue-100 bg-blue-50 text-blue-600 shadow-sm hover:border-blue-200 hover:bg-blue-50"
                    //     : "border-white/80 bg-blue-50 text-slate-700 shadow-sm hover:border-violet-200 hover:bg-white";

                    const state = isLocked
                        ? "locked"
                        : isSubmitted
                        ? "submitted"
                        : isDraft
                        ? "draft"
                        : "normal";

                    const activeClasses = {
                        locked: "scale-[1.01] border-emerald-700 bg-emerald-800 text-white shadow-xl shadow-emerald-900/20",
                        submitted: "scale-[1.01] border-emerald-500 bg-emerald-600 text-white shadow-xl shadow-emerald-900/20",
                        draft: "scale-[1.01] border-blue-500 bg-blue-600 text-white shadow-xl shadow-blue-900/20",
                        normal: "scale-[1.01] border-blue-500 bg-blue-600 text-white shadow-xl shadow-blue-900/20",
                    };

                    const inactiveClasses = {
                        locked: "border-emerald-300 bg-emerald-50 text-emerald-800 shadow-sm hover:border-emerald-400 hover:bg-emerald-50",
                        submitted: "border-emerald-100 bg-emerald-50 text-emerald-600 shadow-sm hover:border-emerald-200 hover:bg-emerald-50",
                        draft: "border-blue-100 bg-blue-50 text-blue-600 shadow-sm hover:border-blue-200 hover:bg-blue-50",
                        normal: "border-white/80 bg-blue-50 text-slate-700 shadow-sm hover:border-violet-200 hover:bg-white",
                    };

                    const buttonClass = active
                        ? activeClasses[state]
                        : inactiveClasses[state];

                    return (
                        <button
                            key={schedule.id ?? index}
                            type="button"
                            onClick={() => onChange(index)}
                            className={[
                                "w-full rounded-[1.35rem] border px-2 py-2 text-center transition-all duration-200",
                                buttonClass
                            ].join(" ")}
                        >
                            <div className="flex items-start justify-center">
                                <div className="min-w-0">
                                    <div
                                        className={[
                                            "truncate whitespace-nowrap text-[14px] font-black leading-tight tracking-[-0.02em] sm:text-base",
                                            active
                                                ? "text-white"
                                                : isLocked
                                                ? "text-emerald-800"
                                                : isSubmitted
                                                ? "text-emerald-600"
                                                : isDraft
                                                ? "text-blue-600"
                                                : "text-slate-900",
                                        ].join(" ")}
                                    >
                                        {getSchedulePeriodLabel(schedule)}
                                    </div>

                                    <div
                                        className={[
                                            "mt-1 truncate text-sm font-semibold",
                                            active
                                                ? "text-white/90"
                                                : isLocked
                                                ? "text-emerald-700"
                                                : isSubmitted
                                                ? "text-emerald-500"
                                                : isDraft
                                                ? "text-blue-500"
                                                : "text-slate-500",
                                        ].join(" ")}
                                    >
                                        {schedule.subject?.subject_code ||
                                            schedule.subject_code ||
                                            "ไม่ระบุรหัส"}
                                    </div>
                                </div>

                                {/* <div
                                    className={[
                                        "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black",
                                        active
                                            ? "bg-white/20 text-white"
                                            : getStatusClass(status),
                                    ].join(" ")}
                                >
                                    {getStatusLabel(status)}
                                </div> */}
                            </div>

                            {/* <div
                                className={[
                                    "mt-3 line-clamp-1 text-sm font-bold",
                                    active ? "text-white/90" : "text-slate-700",
                                ].join(" ")}
                            >
                                {schedule.subject?.name_th ||
                                    schedule.subject?.subject_name ||
                                    schedule.subject_name ||
                                    "ไม่ระบุรายวิชา"}
                            </div> */}

                            {/* <div className="mt-3 flex flex-wrap gap-2">
                                {(schedule.student_groups ||
                                    schedule.groups ||
                                    []
                                ).map((group) => (
                                    <span
                                        key={group.id}
                                        className={[
                                            "rounded-full px-3 py-1 text-xs font-bold",
                                            active
                                                ? "bg-white/20 text-white"
                                                : "bg-blue-100 text-blue-700",
                                        ].join(" ")}
                                    >
                                        {group.short_name_th ||
                                            group.name_th ||
                                            group.group_code}
                                    </span>
                                ))}
                            </div> */}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
