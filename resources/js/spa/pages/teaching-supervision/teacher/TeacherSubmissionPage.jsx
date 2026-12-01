import {
    AlertCircle,
    BookOpenCheck,
    CalendarDays,
    CheckCircle2,
    ClipboardCheck,
    FileText,
    Link2,
    LoaderCircle,
    Pencil,
    RefreshCw,
    Save,
    Send,
    Video,
    X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import ChunkUploadField from "../components/ChunkUploadField";
import CommitteeCard from "../components/CommitteeCard";
import ConfirmSubmitModal from "../components/ConfirmSubmitModal";
import SubmissionStatusBadge from "../components/SubmissionStatusBadge";

const EMPTY_FORM = {
    class_schedule_id: "",
    lesson_unit_no: "",
    lesson_unit_title: "",
    learning_outcomes: "",
    teaching_methods: "",
    teaching_tools: "",
    additional_note: "",
    video_source_type: "upload",
    video_url: "",
    video_access_confirmed: false,
    video_duration_confirmed: false,
};

export default function TeacherSubmissionPage() {
    const [payload, setPayload] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [message, setMessage] = useState(null);
    const [errors, setErrors] = useState({});

    const selected = payload?.selected_assignment || null;
    const submission = selected?.submission || null;
    const canEdit = Boolean(selected?.write_state?.can_edit);
    const canSubmit = Boolean(selected?.write_state?.can_submit);

    const getCookie = useCallback((name) => {
        const prefix = `${name}=`;
        const cookie = document.cookie
            .split("; ")
            .find((item) => item.startsWith(prefix));

        if (!cookie) return null;

        return decodeURIComponent(cookie.slice(prefix.length));
    }, []);

    const ensureCsrfCookie = useCallback(async () => {
        const response = await fetch("/sanctum/csrf-cookie", {
            method: "GET",
            credentials: "same-origin",
            headers: {
                Accept: "application/json",
                "X-Requested-With": "XMLHttpRequest",
            },
        });

        if (!response.ok) {
            throw new Error("ไม่สามารถเตรียม CSRF token ได้");
        }
    }, []);

    const requestJson = useCallback(
        async (url, options = {}) => {
            const method = String(options.method || "GET").toUpperCase();
            const requiresCsrf = !["GET", "HEAD", "OPTIONS"].includes(method);

            if (requiresCsrf && !getCookie("XSRF-TOKEN")) {
                await ensureCsrfCookie();
            }

            const xsrfToken = requiresCsrf
                ? getCookie("XSRF-TOKEN")
                : null;

            const response = await fetch(url, {
                ...options,
                credentials: "same-origin",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    "X-Requested-With": "XMLHttpRequest",
                    ...(xsrfToken
                        ? { "X-XSRF-TOKEN": xsrfToken }
                        : {}),
                    ...(options.headers || {}),
                },
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok) {
                const error = new Error(result?.message || "เกิดข้อผิดพลาด");
                error.validationErrors = result?.errors || {};
                throw error;
            }

            return result;
        },
        [ensureCsrfCookie, getCookie]
    );

    const syncForm = useCallback((assignment) => {
        const current = assignment?.submission;

        setForm({
            class_schedule_id:
                current?.class_schedule_id
                    ? String(current.class_schedule_id)
                    : "",
            lesson_unit_no: current?.lesson_unit_no || "",
            lesson_unit_title: current?.lesson_unit_title || "",
            learning_outcomes: current?.learning_outcomes || "",
            teaching_methods: current?.teaching_methods || "",
            teaching_tools: current?.teaching_tools || "",
            additional_note: current?.additional_note || "",
            video_source_type: current?.video_source_type || "upload",
            video_url: current?.video_url || "",
            video_access_confirmed: Boolean(current?.video_access_confirmed),
            video_duration_confirmed: Boolean(current?.video_duration_confirmed),
        });
    }, []);

    const loadData = useCallback(
        async (assignmentId = null, { preserveForm = false } = {}) => {
            setLoading(true);
            setErrors({});

            try {
                const query = assignmentId
                    ? `?assignment_id=${encodeURIComponent(assignmentId)}`
                    : "";
                const result = await requestJson(
                    `/api/teaching-supervision/my-submission${query}`
                );

                setPayload(result);

                if (!preserveForm) {
                    syncForm(result.selected_assignment);
                    setIsEditing(
                        !hasSavedLearningData(
                            result.selected_assignment?.submission
                        )
                    );
                }
            } catch (error) {
                setMessage({
                    type: "error",
                    text: error?.message || "ไม่สามารถโหลดข้อมูลการนิเทศได้",
                });
            } finally {
                setLoading(false);
            }
        },
        [requestJson, syncForm]
    );

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleAssignmentChange = (event) => {
        setMessage(null);
        loadData(event.target.value);
    };

    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;
        setForm((current) => ({
            ...current,
            [name]: type === "checkbox" ? checked : value,
        }));
        setErrors((current) => ({ ...current, [name]: undefined }));
    };

    const handleVideoSourceChange = (sourceType) => {
        setForm((current) => ({
            ...current,
            video_source_type: sourceType,
            video_access_confirmed: false,
            video_duration_confirmed: false,
        }));
        setErrors((current) => ({
            ...current,
            video: undefined,
            video_url: undefined,
            video_access_confirmed: undefined,
            video_duration_confirmed: undefined,
        }));
    };

    const handleSave = async () => {
        if (!selected || !canEdit) return;

        setSaving(true);
        setErrors({});
        setMessage(null);

        try {
            const result = await requestJson(
                `/api/teaching-supervision/assignments/${selected.id}/submission`,
                {
                    method: "PUT",
                    body: JSON.stringify({
                        ...form,
                        class_schedule_id:
                            form.class_schedule_id || null,
                    }),
                }
            );

            setPayload((current) => ({
                ...current,
                selected_assignment: result.selected_assignment,
                assignments: current.assignments.map((assignment) =>
                    assignment.id === result.selected_assignment.id
                        ? {
                              ...assignment,
                              submission_status:
                                  result.selected_assignment.submission.status,
                              submission_status_label:
                                  result.selected_assignment.submission.status_label,
                              can_edit:
                                  result.selected_assignment.write_state.can_edit,
                          }
                        : assignment
                ),
            }));
            syncForm(result.selected_assignment);
            setIsEditing(false);
            setMessage({ type: "success", text: result.message });
        } catch (error) {
            setErrors(error.validationErrors || {});
            setMessage({
                type: "error",
                text: firstError(error.validationErrors) || error.message,
            });
        } finally {
            setSaving(false);
        }
    };

    const handleSubmit = async () => {
        if (!selected || !canSubmit) return;

        setSubmitting(true);
        setErrors({});
        setMessage(null);

        try {
            await requestJson(
                `/api/teaching-supervision/assignments/${selected.id}/submission`,
                {
                    method: "PUT",
                    body: JSON.stringify({
                        ...form,
                        class_schedule_id:
                            form.class_schedule_id || null,
                    }),
                }
            );

            const result = await requestJson(
                `/api/teaching-supervision/assignments/${selected.id}/submission/submit`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        video_access_confirmed: form.video_access_confirmed,
                        video_duration_confirmed: form.video_duration_confirmed,
                    }),
                }
            );

            setPayload((current) => ({
                ...current,
                selected_assignment: result.selected_assignment,
                assignments: current.assignments.map((assignment) =>
                    assignment.id === result.selected_assignment.id
                        ? {
                              ...assignment,
                              submission_status:
                                  result.selected_assignment.submission.status,
                              submission_status_label:
                                  result.selected_assignment.submission.status_label,
                              can_edit: false,
                          }
                        : assignment
                ),
            }));
            syncForm(result.selected_assignment);
            setIsEditing(false);
            setConfirmOpen(false);
            setMessage({ type: "success", text: result.message });
        } catch (error) {
            setErrors(error.validationErrors || {});
            setConfirmOpen(false);
            if (form.video_source_type === "external_link") {
                setIsEditing(true);
            }
            setMessage({
                type: "error",
                text: firstError(error.validationErrors) || error.message,
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancelEdit = () => {
        syncForm(selected);
        setErrors({});
        setMessage(null);
        setIsEditing(false);
    };

    const selectedSchedule = useMemo(() => {
        return selected?.schedule_options?.find(
            (option) =>
                String(option.id) ===
                String(form.class_schedule_id)
        );
    }, [form.class_schedule_id, selected?.schedule_options]);

    if (loading && !payload) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center">
                <LoaderCircle className="animate-spin text-violet-600" size={34} />
            </div>
        );
    }

    return (
        <div className="space-y-5 pb-6">
            <header className="rounded-3xl border border-white/60 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 text-violet-700">
                            <ClipboardCheck size={20} />
                            <span className="text-sm font-black">
                                ระบบนิเทศการสอน
                            </span>
                        </div>
                        <h1 className="mt-2 text-2xl font-black text-slate-800 sm:text-3xl">
                            ข้อมูลการนิเทศของฉัน
                        </h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                            เลือกรายวิชาและกลุ่มเรียน ระบุหน่วยการเรียนรู้
                            แนบแผนการสอนและคลิปการสอน ก่อนส่งข้อมูลให้คณะกรรมการ
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => loadData(selected?.id, { preserveForm: true })}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
                        รีเฟรชข้อมูล
                    </button>
                </div>
            </header>

            {message ? (
                <div
                    className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
                        message.type === "success"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-red-200 bg-red-50 text-red-700"
                    }`}
                >
                    {message.text}
                </div>
            ) : null}

            {!payload?.assignments?.length ? (
                <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <BookOpenCheck className="mx-auto text-slate-300" size={44} />
                    <h2 className="mt-4 text-lg font-black text-slate-700">
                        ยังไม่มีงานนิเทศที่ได้รับการจัดสรร
                    </h2>
                    <p className="mt-2 text-sm text-slate-500">
                        เมื่อผู้ดูแลจัดสรรครูเข้าสู่ชุดคณะกรรมการแล้ว รายการจะปรากฏที่หน้านี้
                    </p>
                </div>
            ) : null}

            {payload?.assignments?.length ? (
                <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                    <label className="text-sm font-black text-slate-700">
                        รอบนิเทศที่ต้องการดู
                    </label>
                    <select
                        value={selected?.id || ""}
                        onChange={handleAssignmentChange}
                        className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 outline-none ring-violet-100 focus:border-violet-400 focus:ring-4"
                    >
                        {payload.assignments.map((assignment) => (
                            <option key={assignment.id} value={assignment.id}>
                                {assignment.cycle_name} · {assignment.term_label || "-"} · {assignment.submission_status_label}
                            </option>
                        ))}
                    </select>
                </section>
            ) : null}

            {selected ? (
                <>
                    <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <p className="text-xs font-black uppercase tracking-wide text-slate-400">
                                        รอบนิเทศ
                                    </p>
                                    <h2 className="mt-1 text-xl font-black text-slate-800">
                                        {selected.cycle?.name}
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500">
                                        {selected.cycle?.term_label || "-"}
                                    </p>
                                </div>
                                <SubmissionStatusBadge
                                    status={submission?.status}
                                    label={submission?.status_label}
                                />
                            </div>

                            <div className="mt-5 grid gap-3 sm:grid-cols-2">
                                <InfoBox
                                    icon={CalendarDays}
                                    label="ช่วงส่งข้อมูล"
                                    value={`${formatThaiDate(selected.cycle?.submission_start_date)} - ${formatThaiDate(selected.cycle?.submission_end_date)}`}
                                />
                                <InfoBox
                                    icon={CheckCircle2}
                                    label="กำหนดส่ง"
                                    value={formatThaiDate(selected.cycle?.submission_end_date)}
                                />
                            </div>

                            {selected.write_state?.message ? (
                                <div
                                    className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${
                                        submission?.status === "returned"
                                            ? "border-amber-200 bg-amber-50 text-amber-800"
                                            : "border-slate-200 bg-slate-50 text-slate-600"
                                    }`}
                                >
                                    {selected.write_state.message}
                                </div>
                            ) : null}

                            {submission?.status === "returned" && submission?.returned_reason ? (
                                <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
                                    <div className="flex items-center gap-2 font-black text-red-700">
                                        <AlertCircle size={18} /> เหตุผลที่ส่งกลับให้แก้ไข
                                    </div>
                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-red-700">
                                        {submission.returned_reason}
                                    </p>
                                </div>
                            ) : null}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                            <FileSummary
                                icon={FileText}
                                label="แผนการสอน"
                                file={submission?.lesson_plan}
                            />
                            <FileSummary
                                icon={Video}
                                label="คลิปการสอน"
                                file={submission?.video}
                            />
                        </div>
                    </section>

                    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
                        <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                            <div>
                                <h2 className="text-xl font-black text-slate-800">
                                    ข้อมูลการจัดการเรียนรู้
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    {isEditing
                                        ? "กำลังแก้ไขข้อมูล เมื่อบันทึกแล้วระบบจะแสดงเป็นข้อมูลสรุป"
                                        : submission?.status === "submitted"
                                          ? "ข้อมูลที่ส่งให้คณะกรรมการแล้ว"
                                          : "ข้อมูลที่บันทึกไว้ กดแก้ไขข้อมูลเมื่อต้องการเปลี่ยนแปลง"}
                                </p>
                            </div>

                            {isEditing ? (
                                <>
                                    <div>
                                        <FieldLabel required>รายวิชาและกลุ่มผู้เรียน</FieldLabel>
                                        <select
                                            name="class_schedule_id"
                                            value={form.class_schedule_id}
                                            onChange={handleChange}
                                            disabled={!canEdit}
                                            className={inputClass(errors.class_schedule_id)}
                                        >
                                            <option value="">เลือกรายวิชาและกลุ่มผู้เรียน</option>
                                            {(selected.schedule_options || []).map((option) => (
                                                <option key={option.id} value={option.id}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                        <FieldError error={errors.class_schedule_id} />

                                        {selectedSchedule ? (
                                            <div className="mt-3 rounded-2xl bg-violet-50 p-4 text-sm text-violet-800">
                                                <p className="font-black">
                                                    {selectedSchedule.subject_code} {selectedSchedule.subject_name}
                                                </p>
                                                <p className="mt-1">
                                                    {selectedSchedule.group_name} · {selectedSchedule.day_label} {selectedSchedule.period_label}
                                                    {selectedSchedule.room ? ` · ห้อง ${selectedSchedule.room}` : ""}
                                                </p>
                                            </div>
                                        ) : null}
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
                                        <div>
                                            <FieldLabel required>หน่วยการเรียนรู้ที่</FieldLabel>
                                            <input
                                                name="lesson_unit_no"
                                                value={form.lesson_unit_no}
                                                onChange={handleChange}
                                                disabled={!canEdit}
                                                placeholder="เช่น 3"
                                                className={inputClass(errors.lesson_unit_no)}
                                            />
                                            <FieldError error={errors.lesson_unit_no} />
                                        </div>
                                        <div>
                                            <FieldLabel required>ชื่อหน่วยการเรียนรู้</FieldLabel>
                                            <input
                                                name="lesson_unit_title"
                                                value={form.lesson_unit_title}
                                                onChange={handleChange}
                                                disabled={!canEdit}
                                                placeholder="ระบุชื่อหน่วยการเรียนรู้"
                                                className={inputClass(errors.lesson_unit_title)}
                                            />
                                            <FieldError error={errors.lesson_unit_title} />
                                        </div>
                                    </div>

                                    <div>
                                        <FieldLabel required>ผลลัพธ์การเรียนรู้</FieldLabel>
                                        <textarea
                                            name="learning_outcomes"
                                            value={form.learning_outcomes}
                                            onChange={handleChange}
                                            disabled={!canEdit}
                                            rows={5}
                                            placeholder="ระบุผลลัพธ์การเรียนรู้ที่คาดหวังจากหน่วยนี้"
                                            className={inputClass(errors.learning_outcomes)}
                                        />
                                        <FieldError error={errors.learning_outcomes} />
                                    </div>

                                    <div className="grid gap-4 lg:grid-cols-2">
                                        <div>
                                            <FieldLabel required>เทคนิคหรือวิธีการสอนที่ใช้</FieldLabel>
                                            <textarea
                                                name="teaching_methods"
                                                value={form.teaching_methods}
                                                onChange={handleChange}
                                                disabled={!canEdit}
                                                rows={4}
                                                placeholder="เช่น การสาธิต การเรียนรู้แบบร่วมมือ การฝึกปฏิบัติ"
                                                className={inputClass(errors.teaching_methods)}
                                            />
                                            <FieldError error={errors.teaching_methods} />
                                        </div>
                                        <div>
                                            <FieldLabel required>สื่อและเครื่องมือที่ใช้</FieldLabel>
                                            <textarea
                                                name="teaching_tools"
                                                value={form.teaching_tools}
                                                onChange={handleChange}
                                                disabled={!canEdit}
                                                rows={4}
                                                placeholder="เช่น ใบงาน Google Classroom Visual Studio Code"
                                                className={inputClass(errors.teaching_tools)}
                                            />
                                            <FieldError error={errors.teaching_tools} />
                                        </div>
                                    </div>

                                    <div>
                                        <FieldLabel>หมายเหตุเพิ่มเติม</FieldLabel>
                                        <textarea
                                            name="additional_note"
                                            value={form.additional_note}
                                            onChange={handleChange}
                                            disabled={!canEdit}
                                            rows={3}
                                            placeholder="ข้อมูลเพิ่มเติมสำหรับคณะกรรมการ (ถ้ามี)"
                                            className={inputClass(errors.additional_note)}
                                        />
                                        <FieldError error={errors.additional_note} />
                                    </div>

                                    <div className="space-y-4 border-t border-slate-100 pt-5">
                                        <div>
                                            <h3 className="text-lg font-black text-slate-800">
                                                เอกสารและคลิปการสอน
                                            </h3>
                                            <p className="mt-1 text-sm text-slate-500">
                                                ระบบจะตรวจชนิดไฟล์และระยะเวลาวิดีโออีกครั้งที่ Backend
                                            </p>
                                        </div>

                                        <ChunkUploadField
                                            assignmentId={selected.id}
                                            uploadType="lesson_plan"
                                            label="ไฟล์แผนการสอน PDF"
                                            helpText={`รองรับ PDF ขนาดไม่เกิน ${payload.upload_limits.lesson_plan_max_mb} MB`}
                                            accept="application/pdf,.pdf"
                                            maxSizeMb={payload.upload_limits.lesson_plan_max_mb}
                                            existingFile={submission?.lesson_plan}
                                            disabled={!canEdit}
                                            onCompleted={() =>
                                                loadData(selected.id, { preserveForm: true })
                                            }
                                        />

                                        <div>
                                            <FieldLabel required>คลิปการสอน</FieldLabel>
                                            <div className="grid gap-2 sm:grid-cols-2">
                                                <VideoSourceButton
                                                    active={form.video_source_type === "upload"}
                                                    icon={Video}
                                                    label="อัปโหลดไฟล์วิดีโอ"
                                                    onClick={() => handleVideoSourceChange("upload")}
                                                    disabled={!canEdit}
                                                />
                                                <VideoSourceButton
                                                    active={form.video_source_type === "external_link"}
                                                    icon={Link2}
                                                    label="แนบลิงก์วิดีโอ"
                                                    onClick={() => handleVideoSourceChange("external_link")}
                                                    disabled={!canEdit}
                                                />
                                            </div>
                                        </div>

                                        {form.video_source_type === "external_link" ? (
                                            <div className="rounded-3xl border border-violet-200 bg-violet-100/85 p-4 sm:p-5">
                                                <FieldLabel required>ลิงก์คลิปการสอน</FieldLabel>
                                                <input
                                                    type="url"
                                                    name="video_url"
                                                    value={form.video_url}
                                                    onChange={handleChange}
                                                    disabled={!canEdit}
                                                    placeholder="https://drive.google.com/... หรือ https://youtu.be/..."
                                                    className={inputClass(errors.video_url)}
                                                />
                                                <p className="mt-2 text-xs font-semibold leading-5 text-slate-500">
                                                    รองรับ Google Drive, OneDrive, YouTube และลิงก์ HTTPS อื่น ๆ กรุณาตั้งสิทธิ์ให้ผู้ที่มีลิงก์เปิดดูได้
                                                </p>
                                                <FieldError error={errors.video_url} />

                                                <div className="mt-4 space-y-3">
                                                    <ConfirmCheckbox
                                                        name="video_access_confirmed"
                                                        checked={form.video_access_confirmed}
                                                        onChange={handleChange}
                                                        label="ฉันตรวจสอบแล้วว่าผู้ที่มีลิงก์สามารถเปิดดูคลิปได้"
                                                        error={errors.video_access_confirmed}
                                                    />
                                                    <ConfirmCheckbox
                                                        name="video_duration_confirmed"
                                                        checked={form.video_duration_confirmed}
                                                        onChange={handleChange}
                                                        label="ฉันยืนยันว่าคลิปมีความยาวไม่เกิน 15 นาที"
                                                        error={errors.video_duration_confirmed}
                                                    />
                                                </div>
                                            </div>
                                        ) : (
                                            <ChunkUploadField
                                                assignmentId={selected.id}
                                                uploadType="video"
                                                label="ไฟล์คลิปการสอน"
                                                helpText={`รองรับ MP4/MOV ขนาดไม่เกิน ${payload.upload_limits.video_max_mb} MB และไม่เกิน 15 นาที`}
                                                accept="video/mp4,video/quicktime,.mp4,.mov"
                                                maxSizeMb={payload.upload_limits.video_max_mb}
                                                maxDurationSeconds={payload.upload_limits.video_max_duration_seconds}
                                                existingFile={submission?.video_source_type === "upload" ? submission?.video : null}
                                                disabled={!canEdit}
                                                onCompleted={() =>
                                                    loadData(selected.id, { preserveForm: true })
                                                }
                                            />
                                        )}

                                        <FieldError error={errors.lesson_plan} />
                                        <FieldError error={errors.video} />
                                    </div>
                                </>
                            ) : (
                                <SavedSubmissionInfo
                                    submission={submission}
                                    schedule={selectedSchedule}
                                />
                            )}

                            <div
                                className={`-mx-2 mt-6 rounded-2xl border border-violet-100 bg-white/95 px-4 py-3 shadow-lg shadow-violet-950/10 backdrop-blur sm:mx-0 ${
                                    isEditing ? "sticky bottom-3 z-30" : ""
                                }`}
                            >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <p className="text-xs font-semibold leading-5 text-slate-500 sm:text-sm">
                                        {isEditing
                                            ? "กำลังแก้ไขข้อมูล กดบันทึกร่างเพื่อเก็บการเปลี่ยนแปลง"
                                            : canEdit
                                              ? "ข้อมูลถูกบันทึกไว้แล้ว สามารถแก้ไขหรือส่งข้อมูลได้"
                                              : selected.write_state?.message ||
                                                "ข้อมูลถูกล็อกแล้ว"}
                                    </p>

                                    <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                                        {isEditing ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={handleCancelEdit}
                                                    disabled={saving || submitting}
                                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <X size={17} />
                                                    ยกเลิก
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={handleSave}
                                                    disabled={!canEdit || saving || submitting}
                                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 text-sm font-black text-violet-700 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <Save size={17} />
                                                    {saving
                                                        ? "กำลังบันทึก..."
                                                        : "บันทึกร่าง"}
                                                </button>
                                            </>
                                        ) : canEdit ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setErrors({});
                                                    setMessage(null);
                                                    setIsEditing(true);
                                                }}
                                                disabled={saving || submitting}
                                                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 text-sm font-black text-violet-700 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <Pencil size={17} />
                                                แก้ไขข้อมูล
                                            </button>
                                        ) : null}

                                        {canSubmit ? (
                                            <button
                                                type="button"
                                                onClick={() => setConfirmOpen(true)}
                                                disabled={saving || submitting}
                                                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-black text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 ${
                                                    isEditing
                                                        ? "col-span-2 sm:col-span-1"
                                                        : ""
                                                }`}
                                            >
                                                <Send size={17} />
                                                ส่งข้อมูล
                                            </button>
                                        ) : null}
                                    </div>
                                </div>
                            </div>
                        </section>

                        <CommitteeCard team={selected.team} />
                    </div>

                    <ConfirmSubmitModal
                        open={confirmOpen}
                        processing={submitting}
                        onClose={() => setConfirmOpen(false)}
                        onConfirm={handleSubmit}
                    />
                </>
            ) : null}
        </div>
    );
}

function SavedSubmissionInfo({ submission, schedule }) {
    const hasData = hasSavedLearningData(submission);

    if (!hasData) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center">
                <BookOpenCheck className="mx-auto text-slate-300" size={38} />
                <p className="mt-3 text-sm font-black text-slate-600">
                    ยังไม่มีข้อมูลการจัดการเรียนรู้ที่บันทึกไว้
                </p>
                <p className="mt-1 text-xs text-slate-500">
                    กดแก้ไขข้อมูลเพื่อกรอกรายละเอียดและบันทึกร่าง
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-violet-100 bg-violet-50 p-4">
                <p className="text-xs font-black uppercase tracking-wide text-violet-500">
                    รายวิชาและกลุ่มผู้เรียน
                </p>
                <p className="mt-2 text-base font-black text-violet-900">
                    {schedule
                        ? `${schedule.subject_code} ${schedule.subject_name}`
                        : "-"}
                </p>
                <p className="mt-1 text-sm leading-6 text-violet-700">
                    {schedule
                        ? `${schedule.group_name} · ${schedule.day_label} ${schedule.period_label}${schedule.room ? ` · ห้อง ${schedule.room}` : ""}`
                        : "-"}
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
                <ReadOnlyInfo
                    label="หน่วยการเรียนรู้ที่"
                    value={submission?.lesson_unit_no}
                />
                <ReadOnlyInfo
                    label="ชื่อหน่วยการเรียนรู้"
                    value={submission?.lesson_unit_title}
                />
            </div>

            <ReadOnlyInfo
                label="ผลลัพธ์การเรียนรู้"
                value={submission?.learning_outcomes}
                multiline
            />

            <div className="grid gap-4 lg:grid-cols-2">
                <ReadOnlyInfo
                    label="เทคนิคหรือวิธีการสอนที่ใช้"
                    value={submission?.teaching_methods}
                    multiline
                />
                <ReadOnlyInfo
                    label="สื่อและเครื่องมือที่ใช้"
                    value={submission?.teaching_tools}
                    multiline
                />
            </div>

            <ReadOnlyInfo
                label="หมายเหตุเพิ่มเติม"
                value={submission?.additional_note || "ไม่มีหมายเหตุเพิ่มเติม"}
                multiline
                muted={!submission?.additional_note}
            />
        </div>
    );
}

function ReadOnlyInfo({ label, value, multiline = false, muted = false }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-black uppercase tracking-wide text-slate-400">
                {label}
            </p>
            <p
                className={`mt-2 text-sm leading-6 ${
                    muted
                        ? "text-slate-400"
                        : "font-semibold text-slate-700"
                } ${multiline ? "whitespace-pre-wrap" : ""}`}
            >
                {value || "-"}
            </p>
        </div>
    );
}

function InfoBox({ icon: Icon, label, value }) {
    return (
        <div className="rounded-2xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-black text-slate-400">
                <Icon size={15} /> {label}
            </div>
            <p className="mt-2 text-sm font-bold text-slate-700">{value || "-"}</p>
        </div>
    );
}

function FileSummary({ icon: Icon, label, file }) {
    return (
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
                <div
                    className={`rounded-2xl p-3 ${
                        file
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-400"
                    }`}
                >
                    <Icon size={20} />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-xs font-black text-slate-400">{label}</p>
                    <p className="mt-1 truncate text-sm font-black text-slate-700">
                        {file?.name || "ยังไม่ได้อัปโหลด"}
                    </p>
                    {file?.url ? (
                        <a
                            href={file.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-block text-xs font-black text-violet-700 underline underline-offset-2"
                        >
                            เปิดไฟล์
                        </a>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

function VideoSourceButton({ active, icon: Icon, label, onClick, disabled }) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-50 ${
                active
                    ? "border-violet-500 bg-violet-600 text-white shadow-md shadow-violet-200"
                    : "border-slate-200 bg-white text-slate-600 hover:border-violet-200 hover:bg-violet-50"
            }`}
        >
            <Icon size={18} />
            {label}
        </button>
    );
}

function ConfirmCheckbox({ name, checked, onChange, label, error }) {
    return (
        <div>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white p-3 text-sm font-semibold leading-6 text-slate-700 ring-1 ring-slate-200">
                <input
                    type="checkbox"
                    name={name}
                    checked={checked}
                    onChange={onChange}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                />
                <span>{label}</span>
            </label>
            <FieldError error={error} />
        </div>
    );
}

function FieldLabel({ children, required = false }) {
    return (
        <label className="mb-2 block text-sm font-black text-slate-700">
            {children}
            {required ? <span className="ml-1 text-red-500">*</span> : null}
        </label>
    );
}

function FieldError({ error }) {
    const text = Array.isArray(error) ? error[0] : error;

    return text ? <p className="mt-1 text-xs font-semibold text-red-600">{text}</p> : null;
}

function inputClass(error) {
    return `w-full rounded-2xl border bg-white px-4 py-3 text-sm text-slate-700 outline-none transition disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
        error
            ? "border-red-300 ring-4 ring-red-50"
            : "border-slate-200 ring-violet-100 focus:border-violet-400 focus:ring-4"
    }`;
}

function hasSavedLearningData(submission) {
    if (!submission) return false;

    return Boolean(
        submission.class_schedule_id ||
            submission.lesson_unit_no ||
            submission.lesson_unit_title ||
            submission.learning_outcomes ||
            submission.teaching_methods ||
            submission.teaching_tools ||
            submission.additional_note
    );
}

function firstError(errors) {
    if (!errors) return null;

    const value = Object.values(errors).flat()[0];
    return value || null;
}

function formatThaiDate(value) {
    if (!value) return "-";

    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

    if (Number.isNaN(date.getTime())) return "-";

    return new Intl.DateTimeFormat("th-TH", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(date);
}
