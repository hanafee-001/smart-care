import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
    BarChart3,
    CalendarRange,
    Check,
    ChevronLeft,
    ChevronRight,
    Clock3,
    BriefcaseBusiness,
    HeartPulse,
    Loader2,
    Minus,
    ShieldCheck,
    X,
    FileSpreadsheet,
    FileText,
} from "lucide-react";

import MorningAssemblyGroupTabs from "./MorningAssemblyGroupTabs";

const statusMeta = {
    present: {
        label: "มา",
        short: "มา",
        icon: Check,
        text: "text-emerald-700",
        badge: "bg-emerald-50 text-emerald-700 border-emerald-100",
        soft: "bg-emerald-50 text-emerald-700",
    },
    late: {
        label: "สาย",
        short: "สาย",
        icon: Clock3,
        text: "text-amber-700",
        badge: "bg-amber-50 text-amber-700 border-amber-100",
        soft: "bg-amber-50 text-amber-700",
    },
    personal_leave: {
        label: "ลากิจ",
        short: "กิจ",
        icon: BriefcaseBusiness,
        text: "text-blue-700",
        badge: "bg-blue-50 text-blue-700 border-blue-100",
        soft: "bg-blue-50 text-blue-700",
    },
    sick_leave: {
        label: "ลาป่วย",
        short: "ป่วย",
        icon: HeartPulse,
        text: "text-cyan-700",
        badge: "bg-cyan-50 text-cyan-700 border-cyan-100",
        soft: "bg-cyan-50 text-cyan-700",
    },
    absent: {
        label: "ขาด",
        short: "ขาด",
        icon: X,
        text: "text-rose-700",
        badge: "bg-rose-50 text-rose-700 border-rose-100",
        soft: "bg-rose-50 text-rose-700",
    },
    exempted: {
        label: "ยกเว้น",
        short: "ยก",
        icon: ShieldCheck,
        text: "text-violet-700",
        badge: "bg-violet-50 text-violet-700 border-violet-100",
        soft: "bg-violet-50 text-violet-700",
    },
    none: {
        label: "ไม่มีข้อมูล",
        short: "-",
        icon: Minus,
        text: "text-slate-400",
        badge: "bg-slate-50 text-slate-400 border-slate-100",
        soft: "bg-slate-50 text-slate-400",
    },
};

const summaryStatuses = [
    "present",
    "late",
    "personal_leave",
    "sick_leave",
    "absent",
    "exempted",
];

const summaryColumns = [
    { key: "present", label: "มา", color: "text-emerald-700" },
    { key: "late", label: "สาย", color: "text-amber-700" },
    { key: "personal_leave", label: "กิจ", color: "text-blue-700" },
    { key: "sick_leave", label: "ป่วย", color: "text-cyan-700" },
    { key: "absent", label: "ขาด", color: "text-rose-700" },
    { key: "exempted", label: "ยก", color: "text-violet-700" },
];

const summaryHeaderCellClass =
    "min-w-[52px] border-b border-r border-violet-100 bg-violet-50/60 px-2 py-2 text-center font-black";

const summaryHeaderLastCellClass =
    "min-w-[64px] border-b bg-violet-50/60 px-2 py-2 text-center font-black";

const summaryCellClass =
    "border-b border-r border-violet-100 bg-violet-50/20 px-2 py-2 text-center font-semibold";

const summaryLastCellClass =
    "border-b bg-violet-50/20 px-2 py-2 text-center font-semibold";

function StatusBadge({ status }) {
    const meta = statusMeta[status || "none"] || statusMeta.none;
    const Icon = meta.icon;

    return (
        <span
            title={meta.label}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${meta.badge}`}
        >
            <Icon size={16} strokeWidth={2.7} />
        </span>
    );
}

function SummaryChip({ status, value, compact = false }) {
    const meta = statusMeta[status] || statusMeta.none;
    const Icon = meta.icon;

    return (
        <div
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-black ${meta.soft} ${
                compact ? "min-w-[72px]" : "min-w-[96px]"
            }`}
        >
            <Icon size={14} strokeWidth={2.6} />
            <span>{meta.short}</span>
            <span>{value || 0}</span>
        </div>
    );
}

function WeekPicker({ weekOptions, selectedWeek, reportWeekNo, loading, onChange }) {
    if (!weekOptions.length) return null;

    const activeWeek = Number(selectedWeek || reportWeekNo || 1);

    return (
        <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-600">
                <CalendarRange size={16} className="text-blue-600" />
                <span>สัปดาห์ที่</span>
            </div>

            <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-17">
                {weekOptions.map((week) => {
                    const value = Number(week.value);
                    const active = activeWeek === value;

                    return (
                        <button
                            key={value}
                            type="button"
                            disabled={loading && active}
                            onClick={() => onChange(value)}
                            className={[
                                "flex h-6 items-center justify-center rounded-xl border text-sm font-black transition",
                                active
                                    ? "border-blue-600 bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700",
                                loading && active ? "cursor-wait opacity-90" : "",
                            ].join(" ")}
                        >
                            {value}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function WeekHeaderNav({ weekOptions, reportWeekNo, loading, onChange }) {
    const activeWeek = Number(reportWeekNo || 1);
    const currentIndex = weekOptions.findIndex(
        (week) => Number(week.value) === activeWeek
    );

    const previousWeek = currentIndex > 0 ? weekOptions[currentIndex - 1] : null;
    const nextWeek =
        currentIndex >= 0 && currentIndex < weekOptions.length - 1
            ? weekOptions[currentIndex + 1]
            : null;

    return (
        <div className="flex items-center justify-between gap-3">
            {previousWeek ? (
                <button
                    type="button"
                    disabled={loading}
                    onClick={() => onChange(Number(previousWeek.value))}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-blue-600 shadow-sm ring-1 ring-blue-100 transition hover:bg-blue-100 disabled:cursor-wait disabled:opacity-50"
                    title={previousWeek.label || "สัปดาห์ก่อนหน้า"}
                >
                    <ChevronLeft size={18} strokeWidth={2.8} />
                </button>
            ) : (
                <span className="h-8 w-8" />
            )}

            <span className="text-base font-black text-blue-700">
                สัปดาห์ที่ {activeWeek}
            </span>

            {nextWeek ? (
                <button
                    type="button"
                    disabled={loading}
                    onClick={() => onChange(Number(nextWeek.value))}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-blue-600 shadow-sm ring-1 ring-blue-100 transition hover:bg-blue-100 disabled:cursor-wait disabled:opacity-50"
                    title={nextWeek.label || "สัปดาห์ถัดไป"}
                >
                    <ChevronRight size={18} strokeWidth={2.8} />
                </button>
            ) : (
                <span className="h-8 w-8" />
            )}
        </div>
    );
}

function StudentSummaryInline({ summary }) {
    return (
        <div className="grid grid-cols-7 overflow-hidden rounded-2xl border border-slate-100 bg-white text-center text-xs font-black">
            <div className="bg-emerald-50 px-2 py-2 text-emerald-700">{summary?.present || 0}</div>
            <div className="bg-amber-50 px-2 py-2 text-amber-700">{summary?.late || 0}</div>
            <div className="bg-blue-50 px-2 py-2 text-blue-700">{summary?.personal_leave || 0}</div>
            <div className="bg-cyan-50 px-2 py-2 text-cyan-700">{summary?.sick_leave || 0}</div>
            <div className="bg-rose-50 px-2 py-2 text-rose-700">{summary?.absent || 0}</div>
            <div className="bg-violet-50 px-2 py-2 text-violet-700">{summary?.exempted || 0}</div>
            <div className="bg-slate-50 px-2 py-2 text-slate-700">{summary?.attendance_percent ?? 0}%</div>
        </div>
    );
}

function extractDownloadFileName(contentDisposition, fallback) {
    if (!contentDisposition) return fallback;

    const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match?.[1]) {
        try {
            return decodeURIComponent(utf8Match[1]);
        } catch {
            return utf8Match[1];
        }
    }

    const normalMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
    return normalMatch?.[1] || fallback;
}

function downloadBlob(blob, fileName) {
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    window.URL.revokeObjectURL(url);
}

async function getBlobErrorMessage(error, fallback) {
    const payload = error?.response?.data;

    if (payload instanceof Blob) {
        try {
            const text = await payload.text();
            const data = JSON.parse(text);
            return data?.message || fallback;
        } catch {
            return fallback;
        }
    }

    return error?.response?.data?.message || fallback;
}

export default function MorningAssemblyReportPanel({
    groups = [],
    selectedGroup,
    onChangeGroup,
    openMessageModal,
}) {
    const [selectedWeek, setSelectedWeek] = useState(null);
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState(null);
    const requestIdRef = useRef(0);

    const groupId = selectedGroup?.id || null;

    useEffect(() => {
        if (!groupId) {
            setReport(null);
            setSelectedWeek(null);
            return;
        }

        loadReport(selectedWeek);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [groupId, selectedWeek]);

    const loadReport = async (weekNo = null) => {
        if (!groupId) return;

        const requestId = requestIdRef.current + 1;
        requestIdRef.current = requestId;

        setLoading(true);

        try {
            const res = await axios.get(route("teacher.morning-assembly.report"), {
                params: {
                    student_group_id: groupId,
                    week_no: weekNo || undefined,
                },
            });

            if (requestIdRef.current !== requestId) return;

            setReport(res.data);

            if (!weekNo && res.data.week_no) {
                setSelectedWeek(res.data.week_no);
            }
        } catch (error) {
            if (requestIdRef.current !== requestId) return;

            console.error(error);
            openMessageModal?.(
                "โหลดรายงานไม่สำเร็จ",
                error.response?.data?.message ||
                    "ไม่สามารถโหลดสรุปผลเช็คชื่อหน้าเสาธงได้"
            );
        } finally {
            if (requestIdRef.current === requestId) {
                setLoading(false);
            }
        }
    };

    const exportReport = async (format) => {
        if (!groupId || exporting) return;

        const isPdf = format === "pdf";
        const routeName = isPdf
            ? "teacher.morning-assembly.reports.export.pdf"
            : "teacher.morning-assembly.reports.export.excel";

        setExporting(format);

        try {
            const res = await axios.post(
                route(routeName),
                {
                    student_group_id: groupId,
                },
                {
                    responseType: "blob",
                }
            );

            const fallbackName = isPdf
                ? "morning-assembly-report.pdf"
                : "morning-assembly-report.xlsx";

            const fileName = extractDownloadFileName(
                res.headers?.["content-disposition"],
                fallbackName
            );

            downloadBlob(res.data, fileName);
        } catch (error) {
            console.error(error);

            openMessageModal?.(
                "ดาวน์โหลดไม่สำเร็จ",
                await getBlobErrorMessage(
                    error,
                    "ไม่สามารถสร้างไฟล์รายงานเช็คชื่อหน้าเสาธงได้"
                )
            );
        } finally {
            setExporting(null);
        }
    };

    const visibleReport =
        report && Number(report?.group?.id) === Number(groupId) ? report : null;

    const weekOptions = visibleReport?.week_options || [];
    const dates = visibleReport?.dates || [];
    const students = visibleReport?.students || [];
    const hasReportRows = students.length > 0;

    const totals = useMemo(() => {
        const base = {
            present: 0,
            late: 0,
            personal_leave: 0,
            sick_leave: 0,
            absent: 0,
            exempted: 0,
        };

        students.forEach((student) => {
            summaryStatuses.forEach((key) => {
                base[key] += Number(student.summary?.[key] || 0);
            });
        });

        return base;
    }, [students]);

    return (
        <section className="space-y-4 pb-8">
            <MorningAssemblyGroupTabs
                groups={groups}
                selectedGroup={selectedGroup}
                onChange={onChangeGroup}
            />

            <div className="overflow-hidden rounded-[1.75rem] border border-blue-100 bg-white shadow-xl shadow-blue-950/5">
                <div className="border-b border-blue-50 bg-gradient-to-r from-blue-50 via-white to-violet-50 px-4 py-4">
                    <div className="grid gap-4 lg:grid-cols-[minmax(220px,32%)_minmax(0,1fr)] lg:items-start">
                        <div className="lg:pr-2">
                            <div className="flex items-center gap-2 text-sm font-black text-blue-700">
                                <BarChart3 size={18} />
                                สรุปผลเช็คชื่อหน้าเสาธง
                            </div>

                            <h2 className="mt-1 text-xl font-black text-slate-900">
                                {selectedGroup?.short_name_th || selectedGroup?.name_th || "กลุ่มเรียน"}
                            </h2>

                            <p className="mt-1 text-xs font-bold text-slate-500">
                                รายสัปดาห์ พร้อมสรุปรวมสะสมตั้งแต่ต้นภาคเรียนถึงปัจจุบัน
                            </p>

                            <div className="mt-3 flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => exportReport("excel")}
                                    disabled={!hasReportRows || Boolean(exporting)}
                                    className="inline-flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 sm:text-sm"
                                >
                                    {exporting === "excel" ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        <FileSpreadsheet size={16} />
                                    )}
                                    Excel
                                </button>

                                <button
                                    type="button"
                                    onClick={() => exportReport("pdf")}
                                    disabled={!hasReportRows || Boolean(exporting)}
                                    className="inline-flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-black text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 sm:text-sm"
                                >
                                    {exporting === "pdf" ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        <FileText size={16} />
                                    )}
                                    PDF
                                </button>
                            </div>
                        </div>

                        <div className="w-full">
                            <WeekPicker
                                weekOptions={weekOptions}
                                selectedWeek={selectedWeek}
                                reportWeekNo={visibleReport?.week_no}
                                loading={loading}
                                onChange={setSelectedWeek}
                            />
                        </div>
                    </div>
                </div>

                {loading && !hasReportRows && (
                    <div className="px-4 py-10 text-center text-sm font-bold text-slate-500">
                        กำลังโหลดรายงาน...
                    </div>
                )}

                {!loading && !hasReportRows && (
                    <div className="px-4 py-10 text-center text-sm font-bold text-slate-500">
                        ไม่พบข้อมูลรายงานของกลุ่มนี้
                    </div>
                )}

                {hasReportRows && (
                    <div className="relative">
                        {loading && (
                            <div className="pointer-events-none absolute right-4 top-4 z-30 inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-xs font-black text-blue-700 shadow-lg ring-1 ring-blue-100 backdrop-blur">
                                <Loader2 size={14} className="animate-spin" />
                                กำลังอัปเดต...
                            </div>
                        )}

                        <div className={loading ? "transition-opacity duration-150 opacity-80" : "transition-opacity duration-150 opacity-100"}>
                            <div className="hidden overflow-x-auto lg:block">
                                <table className="min-w-full border-collapse text-sm">
                                    <thead>
                                        <tr>
                                            <th
                                                rowSpan={2}
                                                className="sticky left-0 z-20 min-w-[132px] border-b border-r border-slate-100 bg-white px-3 py-3 text-left font-black text-slate-700"
                                            >
                                                รหัสนักศึกษา
                                            </th>
                                            <th
                                                rowSpan={2}
                                                className="sticky left-[132px] z-20 min-w-[260px] border-b border-r border-slate-100 bg-white px-3 py-3 text-left font-black text-slate-700"
                                            >
                                                ชื่อ - สกุล
                                            </th>
                                            <th
                                                colSpan={dates.length}
                                                className="border-b border-r-4 border-blue-100 bg-blue-50/80 px-3 py-2 text-center font-black text-blue-700"
                                            >
                                                <WeekHeaderNav
                                                    weekOptions={weekOptions}
                                                    reportWeekNo={visibleReport?.week_no}
                                                    loading={loading}
                                                    onChange={setSelectedWeek}
                                                />
                                            </th>
                                            <th
                                                colSpan={7}
                                                className="border-b bg-violet-50/80 px-3 py-2 text-center font-black text-violet-700"
                                            >
                                                สรุปสะสม
                                            </th>
                                        </tr>
                                        <tr>
                                            {dates.map((day, index) => (
                                                <th
                                                    key={day.date}
                                                    className={`min-w-[76px] border-b border-slate-100 bg-blue-50/60 px-2 py-2 text-center font-black text-slate-700 ${
                                                        index === dates.length - 1
                                                            ? "border-r-4 border-blue-100"
                                                            : "border-r"
                                                    }`}
                                                >
                                                    {day.label}
                                                </th>
                                            ))}
                                            {summaryColumns.map((column) => (
                                                <th
                                                    key={column.key}
                                                    className={`${summaryHeaderCellClass} ${column.color}`}
                                                >
                                                    {column.label}
                                                </th>
                                            ))}

                                            <th className={`${summaryHeaderLastCellClass} text-slate-700`}>
                                                %
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {students.map((student) => (
                                            <tr key={student.id} className="hover:bg-blue-50/30">
                                                <td className="sticky left-0 z-10 border-b border-r border-slate-100 bg-white px-3 py-3 font-black text-slate-600">
                                                    {student.student_code}
                                                </td>
                                                <td className="sticky left-[132px] z-10 border-b border-r border-slate-100 bg-white px-3 py-3 font-black text-slate-900">
                                                    {student.full_name}
                                                </td>
                                                {dates.map((day, index) => {
                                                    const cell = student.records?.[day.date];
                                                    return (
                                                        <td
                                                            key={`${student.id}-${day.date}`}
                                                            className={`border-b border-slate-100 px-2 py-2 text-center ${
                                                                index === dates.length - 1
                                                                    ? "border-r-4 border-blue-100"
                                                                    : "border-r"
                                                            }`}
                                                        >
                                                            <StatusBadge status={cell?.status || null} />
                                                        </td>
                                                    );
                                                })}

                                                {summaryColumns.map((column) => (
                                                    <td
                                                        key={column.key}
                                                        className={`${summaryCellClass} ${column.color}`}
                                                    >
                                                        {student.summary?.[column.key] || 0}
                                                    </td>
                                                ))}

                                                <td className={`${summaryLastCellClass} text-slate-700`}>
                                                    {student.summary?.attendance_percent ?? 0}%
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="space-y-3 px-3 py-3 lg:hidden">
                                {students.map((student) => (
                                    <div
                                        key={student.id}
                                        className="rounded-3xl border border-slate-100 bg-white p-3 shadow-sm"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <div className="text-xs font-black text-slate-500">
                                                    {student.student_code}
                                                </div>
                                                <div className="truncate text-base font-black text-slate-900">
                                                    {student.full_name}
                                                </div>
                                            </div>
                                            <div className="rounded-xl bg-violet-50 px-2.5 py-1 text-xs font-black text-violet-700">
                                                {student.summary?.attendance_percent ?? 0}%
                                            </div>
                                        </div>

                                        <div className="mt-3 rounded-2xl bg-blue-50/60 p-2">
                                            <div className="mb-2 flex items-center justify-between text-xs font-black text-blue-700">
                                                <WeekHeaderNav
                                                    weekOptions={weekOptions}
                                                    reportWeekNo={visibleReport?.week_no}
                                                    loading={loading}
                                                    onChange={setSelectedWeek}
                                                />
                                            </div>
                                            <div className="grid grid-cols-5 gap-1.5">
                                                {dates.map((day) => {
                                                    const cell = student.records?.[day.date];
                                                    return (
                                                        <div
                                                            key={`${student.id}-${day.date}`}
                                                            className="rounded-2xl bg-white p-2 text-center shadow-sm"
                                                        >
                                                            <div className="mb-1 text-[11px] font-black text-slate-400">
                                                                {day.mobile_label || day.label}
                                                            </div>
                                                            <StatusBadge status={cell?.status || null} />
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="mt-3 rounded-2xl border border-violet-100 bg-violet-50/40 p-2">
                                            <div className="mb-2 text-xs font-black text-violet-700">
                                                สรุปสะสม
                                            </div>
                                            <StudentSummaryInline summary={student.summary} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {hasReportRows && (
                    <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-4">
                        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <div className="text-sm font-black text-slate-800">
                                    สรุปรวมสะสมของกลุ่ม
                                </div>
                                <div className="text-xs font-bold text-slate-500">
                                    รวมข้อมูลตั้งแต่ต้นภาคเรียนถึงวันที่ {visibleReport?.summary_until_date || "-"}
                                </div>
                            </div>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
                            <SummaryChip status="present" value={totals.present} />
                            <SummaryChip status="late" value={totals.late} />
                            <SummaryChip status="personal_leave" value={totals.personal_leave} />
                            <SummaryChip status="sick_leave" value={totals.sick_leave} />
                            <SummaryChip status="absent" value={totals.absent} />
                            <SummaryChip status="exempted" value={totals.exempted} />
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
