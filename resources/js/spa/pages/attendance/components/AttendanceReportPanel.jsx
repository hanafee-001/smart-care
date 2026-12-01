import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import PageCard from "../../../components/user/PageCard";
import AttendanceReportExportModal from "./AttendanceReportExportModal";

import {
    BookOpen,
    UsersRound,
    RefreshCw,
    Download,
    LoaderCircle,
    Check,
    X,
    Minus,
} from "lucide-react";

const statusMeta = {
    present: {
        label: "มา",
        textClassName: "text-emerald-700",
        legendClassName: "bg-emerald-50 text-emerald-700 border-emerald-100",
        icon: Check,
        symbol: "check",
    },
    late: {
        label: "สาย",
        textClassName: "text-amber-700",
        legendClassName: "bg-amber-50 text-amber-700 border-amber-100",
        icon: Check,
        symbol: "check",
    },
    personal_leave: {
        label: "ลากิจ",
        textClassName: "text-blue-700",
        legendClassName: "bg-blue-50 text-blue-700 border-blue-100",
        icon: null,
        symbol: "personal_leave",
        textSymbol: "ก",
    },
    sick_leave: {
        label: "ลาป่วย",
        textClassName: "text-cyan-700",
        legendClassName: "bg-cyan-50 text-cyan-700 border-cyan-100",
        icon: null,
        symbol: "sick_leave",
        textSymbol: "ป",
    },
    absent: {
        label: "ขาด",
        textClassName: "text-rose-700",
        legendClassName: "bg-rose-50 text-rose-700 border-rose-100",
        icon: X,
        symbol: "x",
    },
    none: {
        label: "ยังไม่เช็ค",
        textClassName: "text-slate-300",
        legendClassName: "bg-slate-50 text-slate-400 border-slate-100",
        icon: Minus,
        symbol: "minus",
    },
};

const summaryColumnsFallback = [
    { key: "present", label: "มา", className: "text-emerald-700" },
    { key: "late", label: "สาย", className: "text-amber-700" },
    { key: "personal_leave", label: "กิจ", className: "text-blue-700" },
    { key: "sick_leave", label: "ป่วย", className: "text-cyan-700" },
    { key: "absent", label: "ขาด", className: "text-rose-700" },
    { key: "earned_periods", label: "รวม", className: "text-violet-700" },
    { key: "percent", label: "%", className: "text-slate-700" },
];

const summaryColumnClasses = {
    present: "text-emerald-700",
    late: "text-amber-700",
    personal_leave: "text-blue-700",
    sick_leave: "text-cyan-700",
    absent: "text-rose-700",
    earned_periods: "text-violet-700",
    percent: "text-slate-700",
};

const defaultLegendItems = [
    { status: "present", label: "มา", short_label: "มา", report_symbol: "check" },
    { status: "late", label: "สาย", short_label: "สาย", report_symbol: "check" },
    { status: "personal_leave", label: "ลากิจ", short_label: "กิจ", report_symbol: "personal_leave" },
    { status: "sick_leave", label: "ลาป่วย", short_label: "ป่วย", report_symbol: "sick_leave" },
    { status: "absent", label: "ขาด", short_label: "ขาด", report_symbol: "x" },
    { status: "none", label: "ยังไม่เช็ค", short_label: "-", report_symbol: "minus" },
];

function numberValue(value) {
    if (value === null || value === undefined || value === "") {
        return 0;
    }

    return value;
}

function getCellMeta(status) {
    return statusMeta[status || "none"] || statusMeta.none;
}

function weekStripeClass(weekNo, type = "cell") {
    const isEvenWeek = Number(weekNo) % 2 === 0;

    if (!isEvenWeek) {
        return type === "header" ? "bg-white" : "bg-white";
    }

    return type === "header" ? "bg-violet-50/80" : "bg-violet-100/35";
}

function ReportStatusSymbol({ status, symbol, className = "" }) {
    const meta = getCellMeta(status);
    const Icon = meta.icon;

    if (Icon) {
        return (
            <Icon
                size={15}
                strokeWidth={3}
                className={`shrink-0 ${meta.textClassName} ${className}`}
            />
        );
    }

    return (
        <span
            className={`inline-flex h-[16px] min-w-[16px] items-center justify-center text-[13px] font-bold leading-none ${meta.textClassName} ${className}`}
        >
            {meta.textSymbol || symbol || meta.label}
        </span>
    );
}

function AttendanceCell({ cell }) {
    const status = cell?.status || "none";
    const meta = getCellMeta(status);

    return (
        <span
            className="inline-flex min-w-[1.25rem] items-center justify-center leading-none"
            title={cell?.status_label || meta.label}
        >
            <ReportStatusSymbol
                status={status}
                symbol={cell?.display_symbol || cell?.display || meta.symbol}
            />
        </span>
    );
}

export default function AttendanceReportPanel() {
    const [overview, setOverview] = useState(null);
    const [report, setReport] = useState(null);

    const [activeSubjectId, setActiveSubjectId] = useState(null);
    const [activeGroupId, setActiveGroupId] = useState(null);

    const [loadingOverview, setLoadingOverview] = useState(false);
    const [loadingReport, setLoadingReport] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [isExportOpen, setIsExportOpen] = useState(false);

    const subjects = overview?.subjects || [];

    const activeSubject = useMemo(() => {
        return (
            subjects.find(
                (subject) => Number(subject.id) === Number(activeSubjectId)
            ) || null
        );
    }, [subjects, activeSubjectId]);

    const activeGroups = activeSubject?.groups || [];

    const activeGroup = useMemo(() => {
        return (
            activeGroups.find(
                (group) => Number(group.id) === Number(activeGroupId)
            ) || null
        );
    }, [activeGroups, activeGroupId]);

    useEffect(() => {
        loadOverview();
    }, []);

    useEffect(() => {
        if (!activeSubject) {
            return;
        }

        const groups = activeSubject.groups || [];

        if (groups.length === 0) {
            setActiveGroupId(null);
            return;
        }

        const hasCurrentGroup = groups.some(
            (group) => Number(group.id) === Number(activeGroupId)
        );

        if (!hasCurrentGroup) {
            setActiveGroupId(groups[0].id);
        }
    }, [activeSubjectId, overview]);

    useEffect(() => {
        if (!activeSubjectId || !activeGroupId) {
            setReport(null);
            return;
        }

        loadReport(activeSubjectId, activeGroupId);
    }, [activeSubjectId, activeGroupId]);

    const loadOverview = async () => {
        setLoadingOverview(true);
        setErrorMessage("");

        try {
            const res = await axios.get(
                route("teacher.attendance.reports.overview")
            );

            const loadedOverview = res.data;
            const loadedSubjects = loadedOverview.subjects || [];

            setOverview(loadedOverview);

            if (loadedSubjects.length > 0) {
                const firstSubject = loadedSubjects[0];
                const firstGroup = firstSubject.groups?.[0] || null;

                setActiveSubjectId(firstSubject.id);
                setActiveGroupId(firstGroup?.id || null);
            }
        } catch (error) {
            console.error(error);
            setErrorMessage(
                error.response?.data?.message ||
                    "ไม่สามารถโหลดข้อมูลรายวิชาสำหรับรายงานได้"
            );
        } finally {
            setLoadingOverview(false);
        }
    };

    const loadReport = async (subjectId, groupId) => {
        setLoadingReport(true);
        setErrorMessage("");

        try {
            const res = await axios.get(
                route("teacher.attendance.reports.summary"),
                {
                    params: {
                        subject_id: subjectId,
                        student_group_id: groupId,
                    },
                }
            );

            setReport(res.data);
        } catch (error) {
            console.error(error);
            // setReport(null);
            setErrorMessage(
                error.response?.data?.message ||
                    "ไม่สามารถโหลดรายงานการเข้าเรียนได้"
            );
        } finally {
            setLoadingReport(false);
        }
    };

    const handleSelectSubject = (subject) => {
        const nextSubjectId = subject.id;
        const nextGroupId = subject.groups?.[0]?.id || null;

        const isSameSubject = Number(nextSubjectId) === Number(activeSubjectId);
        const isSameGroup = Number(nextGroupId) === Number(activeGroupId);

        if (isSameSubject && isSameGroup) {
            return;
        }

        setActiveSubjectId(nextSubjectId);
        setActiveGroupId(nextGroupId);

        // ไม่ setReport(null) เพื่อให้ตารางเดิมนิ่งระหว่างโหลด
    };

    const handleSelectGroup = (group) => {
        if (Number(group.id) === Number(activeGroupId)) {
            return;
        }

        setActiveGroupId(group.id);

        // ไม่ setReport(null) เพื่อให้ตารางเดิมนิ่งระหว่างโหลด
    };

    const weeks = report?.weeks || [];
    const students = report?.students || [];
    const summaryColumns = (report?.summary_columns?.length
        ? report.summary_columns
        : summaryColumnsFallback
    ).map((column) => ({
        ...column,
        className: summaryColumnClasses[column.key] || "text-slate-700",
    }));
    const reportLegendItems = report?.legend_items?.length
        ? report.legend_items
        : defaultLegendItems;

    return (
        <div className="space-y-5">
            <PageCard
                title="รายงานการเข้าเรียนรายวิชา"
                description="เลือกวิชาและกลุ่มเรียน เพื่อดูตารางสรุปทั้งภาคเรียน"
                actions={
                    <div className="flex flex-wrap justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setIsExportOpen(true)}
                            disabled={
                                loadingOverview ||
                                loadingReport ||
                                subjects.length === 0
                            }
                            className="inline-flex items-center gap-2 rounded-2xl bg-violet-600 px-3 py-2 text-xs font-black text-white shadow-lg shadow-violet-900/10 transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:px-4 sm:py-2.5 sm:text-sm"
                        >
                            <Download size={16} />
                            ดาวน์โหลดรายงาน
                        </button>

                        <button
                            type="button"
                            onClick={loadOverview}
                            disabled={loadingOverview || loadingReport}
                            className="inline-flex items-center gap-2 rounded-2xl border border-violet-100 bg-white px-3 py-2 text-xs font-black text-violet-700 shadow-sm transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 sm:py-2.5 sm:text-sm"
                        >
                            <RefreshCw size={16} />
                            โหลดใหม่
                        </button>
                    </div>
                }
            >
                {loadingOverview && (
                    <div className="flex items-center justify-center gap-2 rounded-2xl border border-violet-100 bg-violet-50/60 px-4 py-8 text-sm font-bold text-violet-700">
                        <LoaderCircle size={18} className="animate-spin" />
                        กำลังโหลดรายวิชา...
                    </div>
                )}

                {!loadingOverview && subjects.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-violet-100 bg-violet-50/60 px-4 py-8 text-center text-sm font-bold text-slate-500">
                        ไม่พบรายวิชาที่มีตารางสอนในภาคเรียนปัจจุบัน
                    </div>
                )}

                {!loadingOverview && subjects.length > 0 && (
                    <div className="space-y-4">
                        <section>
                            <div className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wide text-violet-600">
                                <BookOpen size={15} />
                                รายวิชา
                            </div>

                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                                {subjects.map((subject) => {
                                    const active =
                                        Number(subject.id) ===
                                        Number(activeSubjectId);

                                    return (
                                        <button
                                            key={subject.id}
                                            type="button"
                                            onClick={() =>
                                                handleSelectSubject(subject)
                                            }
                                            className={`
                                                rounded-2xl border px-3 py-2.5 text-left transition focus:outline-none focus:ring-2 focus:ring-violet-300
                                                ${
                                                    active
                                                        ? "border-violet-500 bg-violet-600 text-white shadow-lg shadow-violet-900/15"
                                                        : "border-violet-100 bg-white text-slate-700 hover:border-violet-200 hover:bg-violet-50/70"
                                                }
                                            `}
                                        >
                                            <div
                                                className={`truncate text-xs font-bold ${
                                                    active
                                                        ? "text-white/80"
                                                        : "text-violet-500"
                                                }`}
                                            >
                                                {subject.subject_code || "-"}
                                            </div>

                                            <div className="mt-1 truncate text-[13px] font-bold leading-tight">
                                                {subject.name_th || subject.label}
                                            </div>

                                            <div
                                                className={`mt-1 text-[11px] font-semibold ${
                                                    active
                                                        ? "text-white/70"
                                                        : "text-slate-400"
                                                }`}
                                            >
                                                {subject.groups?.length || 0} กลุ่มเรียน
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                        {activeSubject && (
                            <section className="rounded-[1.5rem] border border-violet-100 bg-violet-50/70 p-3">
                                <div className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wide text-violet-600">
                                    <UsersRound size={15} />
                                    กลุ่มเรียนของรายวิชานี้
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    {activeGroups.map((group) => {
                                        const active =
                                            Number(group.id) ===
                                            Number(activeGroupId);

                                        return (
                                            <button
                                                key={group.id}
                                                type="button"
                                                onClick={() =>
                                                    handleSelectGroup(group)
                                                }
                                                className={`
                                                    rounded-2xl border px-4 py-2 text-sm font-black transition focus:outline-none focus:ring-2 focus:ring-violet-300
                                                    ${
                                                        active
                                                            ? "border-violet-900 bg-violet-600 text-white shadow-lg shadow-violet-900/15"
                                                            : "border-transparent bg-violet-100 text-violet-700 hover:bg-violet-200"
                                                    }
                                                `}
                                            >
                                                {group.label ||
                                                    group.short_name_th ||
                                                    group.name_th ||
                                                    "กลุ่มเรียน"}
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>
                        )}
                    </div>
                )}
            </PageCard>

            {errorMessage && (
                <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
                    {errorMessage}
                </div>
            )}

            {activeSubject && activeGroup && (
                <div>
                    {loadingReport && !report && (
                        <div className="flex items-center justify-center gap-2 rounded-2xl border border-violet-100 bg-violet-50/60 px-4 py-10 text-sm font-bold text-violet-700">
                            <LoaderCircle size={18} className="animate-spin" />
                            กำลังโหลดรายงาน...
                        </div>
                    )}

                    {!loadingReport && report && students.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-violet-100 bg-violet-50/60 px-4 py-8 text-center text-sm font-bold text-slate-500">
                            ไม่พบรายชื่อนักเรียนในรายวิชาและกลุ่มเรียนนี้
                        </div>
                    )}

                    {report && students.length > 0 && (
                        <>
                            <div className="mb-4 rounded-[1.5rem] border border-violet-100 bg-violet-300/60 p-3">
                                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                    <div className="min-w-0">
                                        <div className="text-xs font-black uppercase tracking-wide text-violet-500">
                                            ตารางเช็คเวลาเรียน
                                        </div>
                                        <div className="mt-1 truncate text-lg font-black text-slate-900">
                                            {report.subject?.subject_code} {report.subject?.name_th}
                                        </div>
                                        <div className="mt-1 text-sm font-bold text-slate-500">
                                            {report.term?.label} • {report.group?.short_name_th || activeGroup.label} • {students.length} คน
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        {/* <div className="rounded-2xl bg-white px-3 py-2 text-center shadow-sm">
                                            <div className="text-[11px] font-bold text-slate-400">
                                                สัปดาห์
                                            </div>
                                            <div className="text-lg font-black text-violet-700">
                                                {report.max_week_no}
                                            </div>
                                        </div> */}

                                        <div className="rounded-2xl bg-white px-3 py-2 text-center shadow-sm">
                                            <div className="text-[11px] font-bold text-slate-400">
                                                นักเรียน
                                            </div>
                                            <div className="text-lg font-black text-slate-800">
                                                {students.length}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                                    {reportLegendItems.map((item) => {
                                        const meta = getCellMeta(item.status);

                                        return (
                                            <div
                                                key={item.status}
                                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${meta.legendClassName}`}
                                            >
                                                <ReportStatusSymbol
                                                    status={item.status}
                                                    symbol={item.report_symbol}
                                                />
                                                <span>{item.label}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="block">
                                <div className="overflow-x-auto rounded-[1.5rem] border border-violet-100 bg-white">
                                    <table className="w-max border-collapse text-xs sm:text-sm">
                                        <thead>
                                            <tr>
                                                <th
                                                    rowSpan={2}
                                                    className="sticky left-0 z-30 hidden w-[108px] min-w-[108px] max-w-[108px] border-b border-r border-violet-100 bg-violet-100 px-3 py-3 text-left text-xs font-bold text-violet-800 sm:table-cell"
                                                >
                                                    รหัส
                                                </th>

                                                <th
                                                    rowSpan={2}
                                                    className="sticky left-0 z-30 w-[150px] min-w-[150px] max-w-[150px] whitespace-nowrap border-b border-r border-violet-100 bg-violet-100 px-2 py-3 text-left text-xs font-bold text-violet-800 sm:left-[108px] sm:w-[220px] sm:min-w-[220px] sm:max-w-[220px] sm:px-3"
                                                >
                                                    ชื่อ-สกุล
                                                </th>

                                                {weeks.map((week) => (
                                                    <th
                                                        key={week.week_no}
                                                        colSpan={
                                                            week.columns
                                                                ?.length || 1
                                                        }
                                                        className="border-b border-r border-violet-100 bg-violet-50 px-2 py-1.5 text-center text-xs font-black text-violet-700"
                                                        title={`สัปดาห์ที่ ${week.week_no}`}
                                                    >
                                                        {week.week_no}
                                                    </th>
                                                ))}

                                                {summaryColumns.map(
                                                    (column, index) => (
                                                        <th
                                                            key={column.key}
                                                            rowSpan={2}
                                                            className={`
                                                                w-[52px] min-w-[52px] max-w-[52px] border-b border-r border-violet-100 bg-violet-100 px-2 py-3 text-center text-xs font-black
                                                                ${index === 0 ? "border-l-2 border-l-violet-200" : ""}
                                                                ${column.className}
                                                            `}
                                                        >
                                                            {column.label}
                                                        </th>
                                                    )
                                                )}
                                            </tr>

                                            <tr>
                                                {weeks.map((week) =>
                                                    (week.columns || []).map(
                                                        (column) => (
                                                            <th
                                                                key={column.key}
                                                                className={`w-[28px] min-w-[28px] max-w-[28px] border-b border-r border-violet-100 px-1 py-1.5 text-center text-[10px] font-semibold text-slate-500 ${weekStripeClass(week.week_no, "header")}`}
                                                            >
                                                                <div className="flex flex-col items-center gap-1">
                                                                    <span>
                                                                        {column.day_label}
                                                                    </span>
                                                                    <span
                                                                        className="leading-none"
                                                                        style={{
                                                                            writingMode:
                                                                                "vertical-rl",
                                                                            transform:
                                                                                "rotate(180deg)",
                                                                        }}
                                                                    >
                                                                        {column.date_label}
                                                                    </span>
                                                                </div>
                                                            </th>
                                                        )
                                                    )
                                                )}
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {students.map((student) => (
                                                <tr
                                                    key={student.id}
                                                    className="hover:bg-violet-50/40"
                                                >
                                                    <td className="sticky left-0 z-20 hidden w-[108px] min-w-[108px] max-w-[108px] border-b border-r border-violet-100 bg-white px-3 py-2 text-xs font-bold text-slate-500 sm:table-cell">
                                                        {student.student_code}
                                                    </td>

                                                    <td className="sticky left-0 z-20 w-[150px] min-w-[150px] max-w-[150px] whitespace-nowrap border-b border-r border-violet-100 bg-white px-2 py-2 text-xs font-medium text-slate-800 sm:left-[108px] sm:w-[220px] sm:min-w-[220px] sm:max-w-[220px] sm:px-3 sm:text-sm">
                                                        {student.full_name}
                                                    </td>

                                                    {weeks.map((week) =>
                                                        (
                                                            week.columns || []
                                                        ).map((column) => (
                                                            <td
                                                                key={
                                                                    column.key
                                                                }
                                                                className={`w-[28px] min-w-[28px] max-w-[28px] border-b border-r border-violet-100 px-1 py-2 text-center ${weekStripeClass(week.week_no, "cell")}`}
                                                            >
                                                                <AttendanceCell
                                                                    cell={
                                                                        student
                                                                            .records?.[
                                                                            column
                                                                                .key
                                                                        ]
                                                                    }
                                                                />
                                                            </td>
                                                        ))
                                                    )}

                                                    {summaryColumns.map(
                                                        (column, index) => (
                                                            <td
                                                                key={
                                                                    column.key
                                                                }
                                                                className={`
                                                                    w-[52px] min-w-[52px] max-w-[52px] border-b border-r border-violet-100 bg-violet-50/30 px-2 py-2 text-center text-sm font-bold
                                                                    ${index === 0 ? "border-l-2 border-l-violet-200" : ""}
                                                                    ${column.className}
                                                                `}
                                                            >
                                                                {numberValue(
                                                                    student
                                                                        .summary?.[
                                                                        column
                                                                            .key
                                                                    ]
                                                                )}
                                                                {column.key ===
                                                                "percent"
                                                                    ? "%"
                                                                    : ""}
                                                            </td>
                                                        )
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                        </>
                    )}
                </div>
            )}

            <AttendanceReportExportModal
                isOpen={isExportOpen}
                subjects={subjects}
                activeSubjectId={activeSubjectId}
                onClose={() => setIsExportOpen(false)}
            />
        </div>
    );
}
