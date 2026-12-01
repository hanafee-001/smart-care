import {
    CalendarDays,
    CalendarRange,
    ClipboardList,
    Edit,
    Trash2,
    UsersRound,
    UserRoundCheck,
} from "lucide-react";

import AdminPagination from "@/admin/Components/AdminPagination";
import {
    editButtonClass,
    deleteButtonClass,
} from "@/admin/utils/actionButtonClasses";
import { formatThaiDateShort } from "@/utils/thaiDate";

const statusClasses = {
    draft: "bg-slate-100 text-slate-600",
    submission_open: "bg-blue-100 text-blue-700",
    evaluation_open: "bg-amber-100 text-amber-700",
    completed: "bg-emerald-100 text-emerald-700",
    closed: "bg-rose-100 text-rose-700",
};

export default function CycleTable({ cycles, onEdit, onDelete }) {
    const items = cycles?.data || [];

    if (!items.length) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-12 text-center text-sm text-slate-500">
                ยังไม่พบข้อมูลรอบนิเทศ
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="hidden overflow-x-auto lg:block">
                <table className="w-full border-collapse text-left text-sm">
                    <thead>
                        <tr className="border-b bg-slate-50 text-slate-600">
                            <th className="px-4 py-3">รอบนิเทศ</th>
                            <th className="px-4 py-3">ช่วงส่งข้อมูล</th>
                            <th className="px-4 py-3">ช่วงประเมิน</th>
                            <th className="px-4 py-3">สถานะ</th>
                            <th className="px-4 py-3">ข้อมูลที่เกี่ยวข้อง</th>
                            <th className="px-4 py-3 text-right">จัดการ</th>
                        </tr>
                    </thead>

                    <tbody>
                        {items.map((cycle) => {
                            const canDelete = canDeleteCycle(cycle);

                            return (
                                <tr
                                    key={cycle.id}
                                    className="border-b text-slate-600 transition hover:bg-slate-50"
                                >
                                    <td className="px-4 py-4 align-top">
                                        <div className="font-bold text-slate-800">
                                            {cycle.name}
                                        </div>
                                        <div className="mt-1 text-xs text-slate-500">
                                            {academicTermLabel(cycle)}
                                        </div>
                                        {cycle.description && (
                                            <p className="mt-2 max-w-md line-clamp-2 text-xs leading-5 text-slate-500">
                                                {cycle.description}
                                            </p>
                                        )}
                                    </td>

                                    <td className="px-4 py-4 align-top">
                                        <DateRange
                                            start={cycle.submission_start_date}
                                            end={cycle.submission_end_date}
                                        />
                                    </td>

                                    <td className="px-4 py-4 align-top">
                                        <DateRange
                                            start={cycle.evaluation_start_date}
                                            end={cycle.evaluation_end_date}
                                        />
                                    </td>

                                    <td className="px-4 py-4 align-top">
                                        <StatusBadge cycle={cycle} />
                                    </td>

                                    <td className="px-4 py-4 align-top">
                                        <RelatedCounts cycle={cycle} />
                                    </td>

                                    <td className="px-4 py-4 align-top text-right">
                                        <div className="flex justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => onEdit(cycle)}
                                                className={editButtonClass}
                                            >
                                                <Edit size={14} />
                                                แก้ไข
                                            </button>

                                            <button
                                                type="button"
                                                disabled={!canDelete}
                                                title={
                                                    canDelete
                                                        ? "ลบรอบนิเทศ"
                                                        : deleteDisabledReason(
                                                              cycle
                                                          )
                                                }
                                                onClick={() =>
                                                    canDelete &&
                                                    onDelete({
                                                        id: cycle.id,
                                                        name: cycle.name,
                                                    })
                                                }
                                                className={`${deleteButtonClass} ${
                                                    !canDelete
                                                        ? "cursor-not-allowed opacity-40"
                                                        : ""
                                                }`}
                                            >
                                                <Trash2 size={14} />
                                                ลบ
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <div className="space-y-3 lg:hidden">
                {items.map((cycle) => {
                    const canDelete = canDeleteCycle(cycle);

                    return (
                        <article
                            key={cycle.id}
                            className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
                        >
                            <div className="flex items-start gap-3">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                                    <CalendarRange size={23} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="min-w-0">
                                            <h2 className="font-bold text-slate-800">
                                                {cycle.name}
                                            </h2>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {academicTermLabel(cycle)}
                                            </p>
                                        </div>

                                        <StatusBadge cycle={cycle} />
                                    </div>

                                    {cycle.description && (
                                        <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
                                            {cycle.description}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <InfoBox
                                    title="ช่วงส่งข้อมูล"
                                    icon={CalendarDays}
                                >
                                    <DateRange
                                        start={cycle.submission_start_date}
                                        end={cycle.submission_end_date}
                                    />
                                </InfoBox>

                                <InfoBox
                                    title="ช่วงประเมิน"
                                    icon={CalendarDays}
                                >
                                    <DateRange
                                        start={cycle.evaluation_start_date}
                                        end={cycle.evaluation_end_date}
                                    />
                                </InfoBox>
                            </div>

                            <div className="mt-3 rounded-xl bg-slate-50 px-3 py-3">
                                <RelatedCounts cycle={cycle} horizontal />
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => onEdit(cycle)}
                                    className={`${editButtonClass} justify-center`}
                                >
                                    <Edit size={14} />
                                    แก้ไข
                                </button>

                                <button
                                    type="button"
                                    disabled={!canDelete}
                                    title={
                                        canDelete
                                            ? "ลบรอบนิเทศ"
                                            : deleteDisabledReason(cycle)
                                    }
                                    onClick={() =>
                                        canDelete &&
                                        onDelete({
                                            id: cycle.id,
                                            name: cycle.name,
                                        })
                                    }
                                    className={`${deleteButtonClass} justify-center ${
                                        !canDelete
                                            ? "cursor-not-allowed opacity-40"
                                            : ""
                                    }`}
                                >
                                    <Trash2 size={14} />
                                    ลบ
                                </button>
                            </div>
                        </article>
                    );
                })}
            </div>

            <AdminPagination links={cycles?.links} />
        </div>
    );
}

function DateRange({ start, end }) {
    if (!start && !end) {
        return <span className="text-slate-400">ยังไม่กำหนด</span>;
    }

    return (
        <div className="space-y-1 text-sm">
            <div>{formatDate(start)}</div>
            <div className="text-xs text-slate-400">ถึง</div>
            <div>{formatDate(end)}</div>
        </div>
    );
}

function StatusBadge({ cycle }) {
    return (
        <span
            className={`inline-flex w-fit shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold ${
                statusClasses[cycle.status] || statusClasses.draft
            }`}
        >
            {cycle.status_label || cycle.status || "ไม่ระบุ"}
        </span>
    );
}

function RelatedCounts({ cycle, horizontal = false }) {
    const items = [
        {
            label: "หัวข้อ",
            value: cycle.sections_count || 0,
            icon: ClipboardList,
        },
        {
            label: "ชุด",
            value: cycle.teams_count || 0,
            icon: UsersRound,
        },
        {
            label: "ครู",
            value: cycle.assignments_count || 0,
            icon: UserRoundCheck,
        },
    ];

    return (
        <div
            className={
                horizontal
                    ? "grid grid-cols-3 gap-2"
                    : "space-y-1.5 text-xs"
            }
        >
            {items.map((item) => {
                const Icon = item.icon;

                return (
                    <div
                        key={item.label}
                        className={`flex items-center gap-1.5 ${
                            horizontal
                                ? "justify-center text-center text-xs text-slate-500"
                                : "text-slate-500"
                        }`}
                    >
                        <Icon size={14} className="shrink-0 text-slate-400" />
                        <span>
                            {item.label} {item.value}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

function InfoBox({ title, icon: Icon, children }) {
    return (
        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Icon size={15} />
                {title}
            </div>
            <div className="text-sm text-slate-700">{children}</div>
        </div>
    );
}

function academicTermLabel(cycle) {
    const term = cycle.academic_term;
    const year = term?.academic_year?.name_th || "-";

    if (!term) return "ไม่พบข้อมูลภาคเรียน";

    if (Number(term.term) === 3) {
        return `ภาคฤดูร้อน ปีการศึกษา ${year}`;
    }

    return `ภาคเรียนที่ ${term.term} ปีการศึกษา ${year}`;
}

function formatDate(value) {
    if (!value) return "-";

    return formatThaiDateShort(value);
}

function canDeleteCycle(cycle) {
    return (
        cycle.status === "draft" &&
        Number(cycle.sections_count || 0) === 0 &&
        Number(cycle.teams_count || 0) === 0 &&
        Number(cycle.assignments_count || 0) === 0
    );
}

function deleteDisabledReason(cycle) {
    if (cycle.status !== "draft") {
        return "ลบได้เฉพาะรอบนิเทศที่มีสถานะร่าง";
    }

    return "รอบนิเทศนี้มีข้อมูลที่เกี่ยวข้องแล้ว";
}
