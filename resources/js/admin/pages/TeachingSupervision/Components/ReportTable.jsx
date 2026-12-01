import { Fragment, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

const scoreStatusClasses = {
    no_score: "bg-slate-100 text-slate-600",
    provisional: "bg-amber-100 text-amber-700",
    complete: "bg-emerald-100 text-emerald-700",
    position_review: "bg-rose-100 text-rose-700",
};

const evaluationStatusClasses = {
    submitted: "bg-emerald-100 text-emerald-700",
    draft: "bg-amber-100 text-amber-700",
    cancelled: "bg-slate-200 text-slate-600",
    pending: "bg-slate-100 text-slate-600",
};

function scoreText(value) {
    return value === null || value === undefined
        ? "–"
        : Number(value).toFixed(2);
}

function dateTimeText(value) {
    if (!value) return "–";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "–";

    return date.toLocaleString("th-TH", {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function EvaluatorDetails({ row }) {
    if (!row.evaluators?.length) {
        return (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
                ยังไม่มีผู้ประเมินที่มีสิทธิ์ให้คะแนน
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[900px] border-collapse text-sm">
                <thead>
                    <tr className="border-b bg-slate-50 text-left text-xs font-semibold text-slate-600">
                        <th className="px-3 py-3">กรรมการ</th>
                        <th className="px-3 py-3">หน้าที่</th>
                        <th className="px-3 py-3">สถานะ</th>
                        <th className="px-3 py-3 text-right">คะแนนดิบ / 50</th>
                        <th className="px-3 py-3 text-right">ตัวหาร</th>
                        <th className="px-3 py-3 text-right">คะแนนแปลง</th>
                        <th className="px-3 py-3">วันที่ส่ง</th>
                    </tr>
                </thead>
                <tbody>
                    {row.evaluators.map((evaluator) => (
                        <tr
                            key={evaluator.team_member_id}
                            className="border-b last:border-b-0"
                        >
                            <td className="px-3 py-3 font-medium text-slate-800">
                                {evaluator.name}
                            </td>
                            <td className="px-3 py-3 text-slate-600">
                                {evaluator.role_label}
                            </td>
                            <td className="px-3 py-3">
                                <span
                                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                        evaluationStatusClasses[
                                            evaluator.status
                                        ] || evaluationStatusClasses.pending
                                    }`}
                                >
                                    {evaluator.status_label}
                                </span>
                                {evaluator.data_warning ? (
                                    <div className="mt-1 text-xs font-medium text-rose-600">
                                        {evaluator.data_warning}
                                    </div>
                                ) : null}
                            </td>
                            <td className="px-3 py-3 text-right tabular-nums text-slate-700">
                                {scoreText(evaluator.raw_score)} / 50
                            </td>
                            <td className="px-3 py-3 text-right tabular-nums text-slate-700">
                                {scoreText(evaluator.divisor)}
                            </td>
                            <td className="px-3 py-3 text-right font-semibold tabular-nums text-slate-800">
                                {scoreText(evaluator.converted_score)}
                            </td>
                            <td className="px-3 py-3 text-slate-600">
                                {dateTimeText(evaluator.submitted_at)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default function ReportTable({ rows = [] }) {
    const [expandedRows, setExpandedRows] = useState({});

    const toggleRow = (assignmentId) => {
        setExpandedRows((current) => ({
            ...current,
            [assignmentId]: !current[assignmentId],
        }));
    };

    if (!rows.length) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
                ไม่พบข้อมูลรายงานตามเงื่อนไขที่เลือก
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[1100px] border-collapse">
                <thead>
                    <tr className="border-b bg-slate-50 text-left text-sm font-semibold text-slate-600">
                        <th className="px-4 py-3">ครูผู้รับการนิเทศ</th>
                        <th className="px-4 py-3">ตำแหน่ง</th>
                        <th className="px-4 py-3">ชุดกรรมการ</th>
                        <th className="px-4 py-3">สถานะการส่งข้อมูล</th>
                        <th className="px-4 py-3 text-center">ส่งคะแนน/ทั้งหมด</th>
                        <th className="px-4 py-3 text-right">คะแนน</th>
                        <th className="px-4 py-3">สถานะคะแนน</th>
                        <th className="px-4 py-3 text-center">รายละเอียด</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => {
                        const expanded = Boolean(expandedRows[row.assignment_id]);

                        return (
                            <Fragment key={row.assignment_id}>
                                <tr className="border-b text-sm hover:bg-slate-50">
                                    <td className="px-4 py-3">
                                        <div className="font-semibold text-slate-800">
                                            {row.teacher.full_name}
                                        </div>
                                        <div className="mt-0.5 text-xs text-slate-500">
                                            {row.teacher.department_name ||
                                                "ไม่ระบุแผนก"}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-slate-700">
                                        {row.teacher.position_label}
                                    </td>
                                    <td className="px-4 py-3 text-slate-700">
                                        {row.team.name}
                                    </td>
                                    <td className="px-4 py-3 text-slate-700">
                                        {row.submission.status_label}
                                    </td>
                                    <td className="px-4 py-3 text-center font-semibold tabular-nums text-slate-700">
                                        {row.submitted_evaluations_count}/
                                        {row.eligible_evaluators_count}
                                    </td>
                                    <td className="px-4 py-3 text-right text-base font-bold tabular-nums text-slate-800">
                                        {scoreText(row.score)}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                scoreStatusClasses[
                                                    row.score_status
                                                ] || scoreStatusClasses.no_score
                                            }`}
                                        >
                                            {row.score_status_label}
                                        </span>
                                        {row.has_data_warning ? (
                                            <div className="mt-1 text-xs font-medium text-rose-600">
                                                มีข้อมูลคะแนนผิดปกติ
                                            </div>
                                        ) : null}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleRow(row.assignment_id)
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50"
                                        >
                                            {expanded ? (
                                                <ChevronUp size={16} />
                                            ) : (
                                                <ChevronDown size={16} />
                                            )}
                                            {expanded ? "ซ่อน" : "ดู"}
                                        </button>
                                    </td>
                                </tr>

                                {expanded ? (
                                    <tr className="border-b bg-slate-50/70">
                                        <td colSpan={8} className="px-4 py-4">
                                            <EvaluatorDetails row={row} />
                                        </td>
                                    </tr>
                                ) : null}
                            </Fragment>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
