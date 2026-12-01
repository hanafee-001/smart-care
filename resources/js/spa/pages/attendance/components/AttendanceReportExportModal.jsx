import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";

import {
    CheckSquare,
    Download,
    FileSpreadsheet,
    FileText,
    LoaderCircle,
    Square,
    X as CloseIcon,
} from "lucide-react";

function getDownloadFileName(response, fallbackName) {
    const disposition = response.headers?.["content-disposition"] || "";

    const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);

    if (utf8Match?.[1]) {
        try {
            return decodeURIComponent(utf8Match[1]);
        } catch {
            return utf8Match[1];
        }
    }

    const plainMatch = disposition.match(/filename="?([^";]+)"?/i);

    return plainMatch?.[1] || fallbackName;
}

async function getBlobErrorMessage(error, fallbackMessage) {
    const responseData = error.response?.data;

    if (responseData instanceof Blob) {
        try {
            const text = await responseData.text();
            const data = JSON.parse(text);

            return data.message || fallbackMessage;
        } catch {
            return fallbackMessage;
        }
    }

    return responseData?.message || fallbackMessage;
}

export default function AttendanceReportExportModal({
    isOpen,
    subjects = [],
    activeSubjectId = null,
    onClose,
}) {
    const [selectedSubjectIds, setSelectedSubjectIds] = useState([]);
    const [loadingFormat, setLoadingFormat] = useState(null);
    const [errorMessage, setErrorMessage] = useState("");

    const allSubjectIds = useMemo(
        () => subjects.map((subject) => Number(subject.id)),
        [subjects]
    );

    const allSelected =
        allSubjectIds.length > 0 &&
        allSubjectIds.every((subjectId) =>
            selectedSubjectIds.includes(subjectId)
        );

    useEffect(() => {
        if (!isOpen) return;

        const activeId = Number(activeSubjectId);
        const hasActiveSubject = allSubjectIds.includes(activeId);

        setSelectedSubjectIds(
            hasActiveSubject
                ? [activeId]
                : allSubjectIds.slice(0, 1)
        );
        setLoadingFormat(null);
        setErrorMessage("");
    }, [isOpen, activeSubjectId, allSubjectIds.join("|")]);

    if (!isOpen) return null;

    const toggleSubject = (subjectId) => {
        const normalizedId = Number(subjectId);

        setSelectedSubjectIds((current) =>
            current.includes(normalizedId)
                ? current.filter((id) => id !== normalizedId)
                : [...current, normalizedId]
        );
    };

    const toggleAll = () => {
        setSelectedSubjectIds(allSelected ? [] : allSubjectIds);
    };

    const downloadReport = async (format) => {
        if (selectedSubjectIds.length === 0 || loadingFormat) {
            if (selectedSubjectIds.length === 0) {
                setErrorMessage("กรุณาเลือกรายวิชาอย่างน้อย 1 วิชา");
            }

            return;
        }

        setLoadingFormat(format);
        setErrorMessage("");

        try {
            const routeName =
                format === "excel"
                    ? "teacher.attendance.reports.export.excel"
                    : "teacher.attendance.reports.export.pdf";

            const response = await axios.post(
                route(routeName),
                {
                    subject_ids: selectedSubjectIds,
                },
                {
                    responseType: "blob",
                }
            );

            const fallbackName =
                format === "excel"
                    ? "attendance-report.xlsx"
                    : "attendance-report.pdf";

            const fileName = getDownloadFileName(response, fallbackName);
            const contentType =
                response.headers?.["content-type"] ||
                (format === "pdf"
                    ? "application/pdf"
                    : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

            const downloadBlob =
                response.data instanceof Blob
                    ? response.data.slice(
                          0,
                          response.data.size,
                          response.data.type || contentType
                      )
                    : new Blob([response.data], { type: contentType });

            const blobUrl = window.URL.createObjectURL(downloadBlob);
            const link = document.createElement("a");

            link.href = blobUrl;
            link.setAttribute("download", fileName);

            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(blobUrl);
            onClose?.();
        } catch (error) {
            console.error("download attendance report error:", error);

            setErrorMessage(
                await getBlobErrorMessage(
                    error,
                    "ไม่สามารถดาวน์โหลดรายงานได้"
                )
            );
        } finally {
            setLoadingFormat(null);
        }
    };

    return createPortal(
        <div
            className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/45 px-4 py-4"
            onClick={loadingFormat ? undefined : onClose}
        >
            <div
                className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="shrink-0 border-b border-violet-100 px-5 py-4">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2">
                                <Download
                                    size={20}
                                    className="text-violet-600"
                                />
                                <h2 className="text-xl font-black text-slate-800">
                                    ดาวน์โหลดรายงานการเข้าเรียน
                                </h2>
                            </div>

                            <p className="mt-1 text-sm font-medium text-slate-500">
                                เลือกรายวิชาที่ต้องการนำไปรวมในไฟล์
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={!!loadingFormat}
                            className="rounded-2xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                            title="ปิด"
                        >
                            <CloseIcon size={22} />
                        </button>
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-5">
                    <div className="mb-4 grid gap-3 md:grid-cols-2">
                        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-3">
                            <div className="flex items-center gap-2 text-sm font-black text-emerald-700">
                                <FileSpreadsheet size={18} />
                                Excel
                            </div>

                            <p className="mt-1 text-xs font-semibold leading-5 text-emerald-700/80">
                                รวมเป็นไฟล์เดียว และแยกหนึ่งรายวิชาต่อหนึ่ง
                                Sheet โดยใช้รหัสวิชาเป็นชื่อ Sheet
                            </p>
                        </div>

                        <div className="rounded-2xl border border-rose-100 bg-rose-50/70 px-4 py-3">
                            <div className="flex items-center gap-2 text-sm font-black text-rose-700">
                                <FileText size={18} />
                                PDF
                            </div>

                            <p className="mt-1 text-xs font-semibold leading-5 text-rose-700/80">
                                กระดาษ A4 แนวนอน และแบ่งช่วงสัปดาห์เป็นหน้าใหม่
                                อัตโนมัติเมื่อตารางกว้างเกินพื้นที่
                            </p>
                        </div>
                    </div>

                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-black text-slate-700">
                            เลือกแล้ว {selectedSubjectIds.length} จาก{" "}
                            {subjects.length} วิชา
                        </div>

                        <button
                            type="button"
                            onClick={toggleAll}
                            disabled={!!loadingFormat}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-50 px-3 py-2 text-xs font-black text-violet-700 transition hover:bg-violet-100 disabled:opacity-50"
                        >
                            {allSelected ? (
                                <CheckSquare size={16} />
                            ) : (
                                <Square size={16} />
                            )}
                            {allSelected ? "ยกเลิกทั้งหมด" : "เลือกทั้งหมด"}
                        </button>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                        {subjects.map((subject) => {
                            const subjectId = Number(subject.id);
                            const selected =
                                selectedSubjectIds.includes(subjectId);

                            return (
                                <button
                                    key={subject.id}
                                    type="button"
                                    onClick={() => toggleSubject(subjectId)}
                                    disabled={!!loadingFormat}
                                    className={[
                                        "flex items-start gap-3 rounded-2xl border px-4 py-3 text-left transition",
                                        selected
                                            ? "border-violet-400 bg-violet-50 text-violet-900 shadow-sm"
                                            : "border-slate-200 bg-white text-slate-700 hover:border-violet-200 hover:bg-violet-50/50",
                                        loadingFormat
                                            ? "cursor-not-allowed opacity-60"
                                            : "",
                                    ].join(" ")}
                                >
                                    <span className="mt-0.5 shrink-0 text-violet-600">
                                        {selected ? (
                                            <CheckSquare size={19} />
                                        ) : (
                                            <Square size={19} />
                                        )}
                                    </span>

                                    <span className="min-w-0">
                                        <span className="block truncate text-xs font-black text-violet-600">
                                            {subject.subject_code || "-"}
                                        </span>
                                        <span className="mt-1 block text-sm font-bold leading-5">
                                            {subject.name_th ||
                                                subject.label ||
                                                "ไม่ระบุชื่อรายวิชา"}
                                        </span>
                                        <span className="mt-1 block text-xs font-semibold text-slate-400">
                                            {subject.groups?.length || 0}{" "}
                                            กลุ่มเรียน
                                        </span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {errorMessage && (
                        <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
                            {errorMessage}
                        </div>
                    )}
                </div>

                <div className="shrink-0 border-t border-violet-100 bg-white px-5 py-4">
                    <div className="flex flex-col justify-end gap-2 sm:flex-row">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={!!loadingFormat}
                            className="rounded-2xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
                        >
                            ยกเลิก
                        </button>

                        <button
                            type="button"
                            onClick={() => downloadReport("excel")}
                            disabled={
                                selectedSubjectIds.length === 0 ||
                                !!loadingFormat
                            }
                            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                            {loadingFormat === "excel" ? (
                                <LoaderCircle
                                    size={18}
                                    className="animate-spin"
                                />
                            ) : (
                                <FileSpreadsheet size={18} />
                            )}
                            {loadingFormat === "excel"
                                ? "กำลังสร้าง Excel..."
                                : "ดาวน์โหลด Excel"}
                        </button>

                        <button
                            type="button"
                            onClick={() => downloadReport("pdf")}
                            disabled={
                                selectedSubjectIds.length === 0 ||
                                !!loadingFormat
                            }
                            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-rose-900/10 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                            {loadingFormat === "pdf" ? (
                                <LoaderCircle
                                    size={18}
                                    className="animate-spin"
                                />
                            ) : (
                                <FileText size={18} />
                            )}
                            {loadingFormat === "pdf"
                                ? "กำลังสร้าง PDF..."
                                : "ดาวน์โหลด PDF"}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
