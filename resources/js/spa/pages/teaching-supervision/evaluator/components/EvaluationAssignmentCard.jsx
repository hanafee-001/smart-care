import {
    BookOpenCheck,
    Building2,
    CalendarDays,
    ChevronRight,
    Clock3,
    UserRound,
} from "lucide-react";

import EvaluationStatusBadge from "./EvaluationStatusBadge";

function actionLabel(assignment) {
    const status = assignment.evaluation?.status;
    if (status === "submitted") return "ดูผลประเมิน";
    if (status === "draft") return "ประเมินต่อ";
    if (status === "tracking") return "ดูข้อมูล";
    return "เริ่มประเมิน";
}

function subjectLine(schedule) {
    if (!schedule) return "ยังไม่ระบุรายวิชา";

    return [schedule.subject_code, schedule.subject_name]
        .filter(Boolean)
        .join(" ");
}

export default function EvaluationAssignmentCard({
    assignment,
    active = false,
    onClick,
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`w-full rounded-3xl border p-4 text-left transition sm:p-5 ${
                active
                    ? "border-violet-300 bg-violet-50 shadow-lg shadow-violet-950/5"
                    : "border-slate-200 bg-white hover:border-violet-200 hover:bg-violet-50/40"
            }`}
        >
            <div className="flex items-start gap-3">
                <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                        active
                            ? "bg-violet-600 text-white"
                            : "bg-slate-100 text-slate-500"
                    }`}
                >
                    <UserRound size={20} />
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="truncate text-base font-black text-slate-800">
                                {assignment.teacher?.name || "ไม่ระบุชื่อครู"}
                            </p>
                            <p className="mt-0.5 truncate text-xs font-semibold text-slate-500">
                                {assignment.teacher?.position || "ครู"}
                            </p>
                        </div>

                        <EvaluationStatusBadge
                            status={assignment.evaluation?.status}
                            label={assignment.evaluation?.status_label}
                        />
                    </div>

                    <div className="mt-4 space-y-2 text-sm text-slate-600">
                        <div className="flex items-start gap-2">
                            <BookOpenCheck
                                size={16}
                                className="mt-0.5 shrink-0 text-violet-500"
                            />
                            <span className="font-bold">
                                {subjectLine(assignment.schedule)}
                            </span>
                        </div>

                        <div className="flex items-start gap-2">
                            <Building2
                                size={16}
                                className="mt-0.5 shrink-0 text-sky-500"
                            />
                            <span>
                                {assignment.teacher?.department_name || "ไม่ระบุแผนก"}
                            </span>
                        </div>

                        <div className="flex items-start gap-2">
                            <CalendarDays
                                size={16}
                                className="mt-0.5 shrink-0 text-emerald-500"
                            />
                            <span>{assignment.cycle?.name || "ไม่ระบุรอบนิเทศ"}</span>
                        </div>

                        <div className="flex items-start gap-2">
                            <Clock3
                                size={16}
                                className="mt-0.5 shrink-0 text-amber-500"
                            />
                            <span>
                                {assignment.schedule?.day_label || "-"}{" "}
                                {assignment.schedule?.period_label || ""}
                            </span>
                        </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                        <span className="truncate text-xs font-bold text-slate-400">
                            {assignment.member?.member_role_label || "สมาชิกคณะกรรมการ"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-black text-violet-700">
                            {actionLabel(assignment)}
                            <ChevronRight size={15} />
                        </span>
                    </div>
                </div>
            </div>
        </button>
    );
}
