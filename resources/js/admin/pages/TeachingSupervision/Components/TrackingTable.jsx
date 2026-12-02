import {
    CheckCircle2,
    CircleDashed,
    FileText,
    RotateCcw,
    Video,
} from "lucide-react";

import AdminPagination from "@/admin/Components/AdminPagination";
import { formatThaiDateShort } from "@/utils/thaiDate";

export default function TrackingTable({
    rows,
    canReturnSubmission = false,
    onReturnSubmission,
}) {
    const items = rows?.data || [];

    if (!items.length) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
                ไม่พบข้อมูลครูตามเงื่อนไขที่เลือก
            </div>
        );
    }

    return (
        <section className="space-y-3">
            <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 lg:block">
                <table className="w-full min-w-[1160px] text-left text-sm">
                    <thead>
                        <tr className="border-b bg-slate-50 text-slate-600">
                            <th className="px-4 py-3">ครูผู้รับการนิเทศ</th>
                            <th className="px-4 py-3">ชุดกรรมการ</th>
                            <th className="px-4 py-3">สถานะ</th>
                            <th className="px-4 py-3">เอกสาร</th>
                            <th className="px-4 py-3">การประเมิน</th>
                            <th className="px-4 py-3">วันที่ดำเนินการ</th>
                            {canReturnSubmission && (
                                <th className="px-4 py-3 text-right">จัดการ</th>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((row) => (
                            <tr
                                key={row.assignment_id}
                                className="border-b bg-white align-top hover:bg-slate-50/70"
                            >
                                <td className="px-4 py-3">
                                    <TeacherInfo row={row} />
                                </td>
                                <td className="px-4 py-3">
                                    <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                                        {row.team_name}
                                    </span>
                                </td>
                                <td className="px-4 py-3">
                                    <StatusBadge
                                        status={row.status}
                                        label={row.status_label}
                                    />
                                    {row.returned_reason && (
                                        <p className="mt-1 max-w-56 text-xs text-red-600">
                                            {row.returned_reason}
                                        </p>
                                    )}
                                </td>
                                <td className="px-4 py-3">
                                    <DocumentStatus row={row} />
                                </td>
                                <td className="px-4 py-3">
                                    <EvaluationProgress row={row} />
                                </td>
                                <td className="px-4 py-3 text-xs text-slate-500">
                                    <DateStatus row={row} />
                                </td>
                                {canReturnSubmission && (
                                    <td className="px-4 py-3 text-right">
                                        <ReturnAction
                                            row={row}
                                            onReturn={onReturnSubmission}
                                        />
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="space-y-3 lg:hidden">
                {items.map((row) => (
                    <article
                        key={row.assignment_id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <TeacherInfo row={row} />
                            <StatusBadge
                                status={row.status}
                                label={row.status_label}
                            />
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <InfoBox label="ชุดคณะกรรมการ">
                                <span className="font-bold text-blue-700">
                                    {row.team_name}
                                </span>
                            </InfoBox>
                            <InfoBox label="เอกสารประกอบ">
                                <DocumentStatus row={row} />
                            </InfoBox>
                            <InfoBox label="ความคืบหน้าการประเมิน">
                                <EvaluationProgress row={row} />
                            </InfoBox>
                            <InfoBox label="วันที่ดำเนินการ">
                                <DateStatus row={row} />
                            </InfoBox>
                        </div>

                        {row.returned_reason && (
                            <div className="mt-3 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">
                                เหตุผลที่ส่งกลับ: {row.returned_reason}
                            </div>
                        )}

                        {canReturnSubmission && (
                            <div className="mt-3 flex justify-end border-t border-slate-100 pt-3">
                                <ReturnAction
                                    row={row}
                                    onReturn={onReturnSubmission}
                                />
                            </div>
                        )}
                    </article>
                ))}
            </div>

            <AdminPagination links={rows?.links} />
        </section>
    );
}

function TeacherInfo({ row }) {
    return (
        <div className="min-w-0">
            <div className="font-bold text-slate-800">{row.teacher_name}</div>
            <div className="mt-0.5 text-xs text-slate-500">
                {row.teacher_position || row.teacher_position_short}
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
                {row.department_name}
            </div>
        </div>
    );
}

function DocumentStatus({ row }) {
    return (
        <div className="flex flex-wrap gap-1.5">
            <DocumentBadge
                icon={FileText}
                label="แผน PDF"
                ready={row.has_lesson_plan}
            />
            <DocumentBadge
                icon={Video}
                label="วิดีโอ"
                ready={row.has_video}
            />
        </div>
    );
}

function DocumentBadge({ icon: Icon, label, ready }) {
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                ready
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-400"
            }`}
        >
            <Icon size={13} /> {label}
            {ready ? " ✓" : " -"}
        </span>
    );
}

function EvaluationProgress({ row }) {
    if (!row.has_submission) {
        return <span className="text-xs text-slate-400">ยังไม่มีงานประเมิน</span>;
    }

    if (!row.required_evaluations_count) {
        return <span className="text-xs text-amber-600">ยังไม่มีผู้ประเมิน</span>;
    }

    return (
        <div className="min-w-40">
            <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-slate-600">
                    ส่งแล้ว {row.submitted_evaluations_count}/
                    {row.required_evaluations_count}
                </span>
                <span className="font-black text-emerald-700">
                    {row.evaluation_progress_percent}%
                </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${row.evaluation_progress_percent}%` }}
                />
            </div>
            {row.cancelled_evaluations_count > 0 && (
                <div className="mt-1 text-[11px] text-slate-400">
                    ยกเว้น {row.cancelled_evaluations_count} รายการ
                </div>
            )}
        </div>
    );
}

function DateStatus({ row }) {
    const items = [
        row.released_at
            ? ["เผยแพร่", row.released_at]
            : row.approved_at
              ? ["รับรอง", row.approved_at]
              : row.returned_at
                ? ["ส่งกลับแก้ไข", row.returned_at]
                : row.submitted_at
                  ? ["ส่งข้อมูล", row.submitted_at]
                  : ["จัดสรร", row.assigned_at],
    ];

    return (
        <div className="space-y-1">
            {items.map(([label, value]) => (
                <div key={label}>
                    <span className="font-semibold text-slate-600">{label}</span>{" "}
                    {formatDate(value)}
                </div>
            ))}
        </div>
    );
}

function formatDate(value) {
    if (!value) return "-";

    try {
        return formatThaiDateShort(value);
    } catch {
        return String(value).slice(0, 10);
    }
}

function InfoBox({ label, children }) {
    return (
        <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                {label}
            </div>
            <div className="text-sm text-slate-600">{children}</div>
        </div>
    );
}


function ReturnAction({ row, onReturn }) {
    if (row.can_return_submission) {
        return (
            <button
                type="button"
                onClick={() => onReturn?.(row)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:border-red-300 hover:bg-red-100"
            >
                <RotateCcw size={15} />
                ส่งกลับแก้ไข
            </button>
        );
    }

    if (
        ["submitted", "in_review"].includes(row.status) &&
        row.return_blocked_reason
    ) {
        return (
            <span className="inline-block max-w-36 text-right text-[11px] leading-4 text-slate-400">
                {row.return_blocked_reason}
            </span>
        );
    }

    return <span className="text-xs text-slate-300">-</span>;
}

function StatusBadge({ status, label }) {
    const classes = {
        not_submitted: "bg-slate-100 text-slate-600",
        draft: "bg-amber-100 text-amber-700",
        returned: "bg-red-100 text-red-700",
        submitted: "bg-blue-100 text-blue-700",
        in_review: "bg-indigo-100 text-indigo-700",
        evaluated: "bg-emerald-100 text-emerald-700",
        approved: "bg-violet-100 text-violet-700",
        released: "bg-teal-100 text-teal-700",
    };

    const Icon = ["evaluated", "approved", "released"].includes(status)
        ? CheckCircle2
        : CircleDashed;

    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                classes[status] || "bg-slate-100 text-slate-600"
            }`}
        >
            <Icon size={13} /> {label}
        </span>
    );
}
