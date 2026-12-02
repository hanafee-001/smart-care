import {
    Clock3,
    FileUp,
    Pause,
    Play,
    RotateCcw,
    Trash2,
} from "lucide-react";
import { useRef, useState } from "react";

import useChunkUpload from "../hooks/useChunkUpload";
import {
    formatDuration,
    readVideoDurationSeconds,
} from "../helpers/videoMetadata";

export default function ChunkUploadField({
    assignmentId,
    uploadType,
    label,
    helpText,
    accept,
    maxSizeMb,
    maxDurationSeconds,
    existingFile = null,
    disabled = false,
    onCompleted,
}) {
    const inputRef = useRef(null);
    const [validationError, setValidationError] = useState("");
    const [selectedDuration, setSelectedDuration] = useState(null);
    const [validatingFile, setValidatingFile] = useState(false);
    const upload = useChunkUpload({ onCompleted });

    const isVideo = uploadType === "video";
    const effectiveMaxDuration = isVideo
        ? Number(maxDurationSeconds || 15 * 60)
        : null;

    const busy =
        validatingFile ||
        ["initializing", "uploading", "completing"].includes(upload.status);

    const handleFile = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";

        if (!file || disabled) return;

        setValidationError("");
        setSelectedDuration(null);

        if (maxSizeMb && file.size > maxSizeMb * 1024 * 1024) {
            setValidationError(`ไฟล์มีขนาดเกิน ${maxSizeMb} MB`);
            return;
        }

        if (isVideo) {
            setValidatingFile(true);

            try {
                const duration = await readVideoDurationSeconds(file);
                setSelectedDuration(duration);

                if (effectiveMaxDuration && duration > effectiveMaxDuration) {
                    setValidationError(
                        `วิดีโอมีความยาว ${formatDuration(
                            duration
                        )} เกินกำหนดสูงสุด ${formatDuration(
                            effectiveMaxDuration
                        )}`
                    );
                    return;
                }
            } catch (error) {
                setValidationError(
                    error?.message || "ไม่สามารถตรวจสอบวิดีโอได้"
                );
                return;
            } finally {
                setValidatingFile(false);
            }
        }

        await upload.start(file, { assignmentId, uploadType });
    };

    return (
        <section
            className={`rounded-2xl border p-4 ${
                disabled
                    ? "border-slate-200 bg-slate-50"
                    : "border-slate-200 bg-white"
            }`}
        >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h3 className="font-bold text-slate-800">{label}</h3>
                    {helpText ? (
                        <p className="mt-1 text-sm text-slate-500">{helpText}</p>
                    ) : null}
                </div>

                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={busy || disabled || !assignmentId}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <FileUp size={17} />
                    {validatingFile ? "กำลังตรวจสอบ..." : "เลือกไฟล์"}
                </button>

                <input
                    ref={inputRef}
                    type="file"
                    accept={accept}
                    onChange={handleFile}
                    disabled={disabled}
                    className="hidden"
                />
            </div>

            {validationError ? (
                <div className="mt-3 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {validationError}
                </div>
            ) : null}

            {isVideo && selectedDuration && !validationError ? (
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
                    <Clock3 size={15} />
                    ระยะเวลาที่ Browser ตรวจพบ {formatDuration(selectedDuration)}
                </div>
            ) : null}

            {existingFile && upload.status === "idle" ? (
                <div className="mt-3 flex flex-col gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div>ไฟล์ปัจจุบัน: {existingFile.name}</div>
                        {existingFile.duration_seconds ? (
                            <div className="mt-0.5 text-xs text-emerald-600">
                                ระยะเวลา {formatDuration(existingFile.duration_seconds)}
                            </div>
                        ) : null}
                    </div>
                    {existingFile.url ? (
                        <a
                            href={existingFile.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-black text-emerald-700 underline underline-offset-2"
                        >
                            เปิดไฟล์
                        </a>
                    ) : null}
                </div>
            ) : null}

            {upload.status !== "idle" && upload.status !== "cancelled" ? (
                <div className="mt-4 space-y-3">
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                            className="h-full rounded-full bg-blue-600 transition-all"
                            style={{ width: `${Math.min(100, upload.progress)}%` }}
                        />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span>
                            {statusLabel(upload.status)} · {Math.round(upload.progress)}%
                        </span>
                        <span>
                            {upload.uploadedChunks}/{upload.totalChunks} ส่วน
                        </span>
                    </div>

                    {upload.error ? (
                        <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
                            {upload.error}
                        </div>
                    ) : null}

                    <div className="flex flex-wrap gap-2">
                        {upload.status === "uploading" ? (
                            <button
                                type="button"
                                onClick={upload.pause}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-700"
                            >
                                <Pause size={14} /> หยุดชั่วคราว
                            </button>
                        ) : null}

                        {upload.status === "paused" ? (
                            <button
                                type="button"
                                onClick={upload.resume}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-3 py-2 text-xs font-semibold text-emerald-700"
                            >
                                <Play size={14} /> อัปโหลดต่อ
                            </button>
                        ) : null}

                        {upload.status === "error" ? (
                            <button
                                type="button"
                                onClick={upload.resume}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-100 px-3 py-2 text-xs font-semibold text-blue-700"
                            >
                                <RotateCcw size={14} /> ลองต่ออีกครั้ง
                            </button>
                        ) : null}

                        {!['completed', 'completing'].includes(upload.status) ? (
                            <button
                                type="button"
                                onClick={upload.cancel}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600"
                            >
                                <Trash2 size={14} /> ยกเลิก
                            </button>
                        ) : null}
                    </div>
                </div>
            ) : null}
        </section>
    );
}

function statusLabel(status) {
    const labels = {
        initializing: "กำลังเตรียมการอัปโหลด",
        uploading: "กำลังอัปโหลด",
        paused: "หยุดชั่วคราว",
        completing: "กำลังรวมและตรวจสอบไฟล์",
        completed: "อัปโหลดสำเร็จ",
        error: "เกิดข้อผิดพลาด",
    };

    return labels[status] || status;
}
