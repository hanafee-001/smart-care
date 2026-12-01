import {
    BookOpenCheck,
    Building2,
    CalendarRange,
    CheckCircle2,
    ClipboardCheck,
    Clock3,
    FileText,
    ExternalLink,
    GraduationCap,
    Info,
    ListChecks,
    PlaySquare,
    ShieldCheck,
    UserRound,
    UsersRound,
} from "lucide-react";

import EvaluationStatusBadge from "./EvaluationStatusBadge";
import EvaluationFormPanel from "./EvaluationFormPanel";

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

function formatBytes(value) {
    const bytes = Number(value || 0);

    if (!Number.isFinite(bytes) || bytes <= 0) return "-";

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(seconds) {
    const total = Number(seconds || 0);

    if (!Number.isFinite(total) || total <= 0) return "-";

    const minutes = Math.floor(total / 60);
    const remain = Math.floor(total % 60);

    return `${minutes}:${String(remain).padStart(2, "0")} นาที`;
}

function InfoBox({ icon: Icon, label, value }) {
    return (
        <div className="rounded-2xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-black text-slate-400">
                <Icon size={15} />
                {label}
            </div>
            <p className="mt-2 text-sm font-bold leading-6 text-slate-700">
                {value || "-"}
            </p>
        </div>
    );
}

function FileCard({ icon: Icon, label, file, meta }) {
    return (
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
                <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                        file
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-400"
                    }`}
                >
                    <Icon size={22} />
                </div>

                <div className="min-w-0 flex-1">
                    <p className="text-xs font-black text-slate-400">{label}</p>
                    <p className="mt-1 truncate text-sm font-black text-slate-800">
                        {file?.name || "ไม่พบไฟล์"}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-400">
                        {file ? meta : "ครูยังไม่ได้แนบไฟล์"}
                    </p>

                    {file?.url ? (
                        <a
                            href={file.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2 text-xs font-black text-violet-700 transition hover:bg-violet-100"
                        >
                            {file?.is_external ? (
                                <ExternalLink size={14} />
                            ) : null}
                            {file?.is_external ? "เปิดลิงก์" : "เปิดไฟล์"}
                        </a>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

function CommitteeMember({ member }) {
    return (
        <div className="flex items-start gap-3 rounded-2xl bg-slate-50 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-violet-600 shadow-sm ring-1 ring-slate-100">
                <UserRound size={18} />
            </div>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black text-slate-700">
                    {member.name}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-slate-400">
                    {member.member_role_label}
                </p>
                {member.position_label || member.department_name ? (
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                        {[member.position_label, member.department_name]
                            .filter(Boolean)
                            .join(" · ")}
                    </p>
                ) : null}
            </div>
        </div>
    );
}

export default function EvaluationDetailPanel({
    assignment,
    onRefresh,
    onDirtyChange,
    onRegisterSaveDraft,
    onSubmitted,
}) {
    if (!assignment) {
        return (
            <div className="flex min-h-96 items-center justify-center rounded-[2rem] border border-dashed border-slate-300 bg-white/70 p-8 text-center">
                <div>
                    <ClipboardCheck
                        size={42}
                        className="mx-auto text-slate-300"
                    />
                    <h3 className="mt-4 text-lg font-black text-slate-700">
                        เลือกรายการที่ต้องการดู
                    </h3>
                    <p className="mt-2 text-sm text-slate-500">
                        เลือกครูจากแท็บรายชื่อครูหรือแถบเลือกครูด้านบนเพื่อดูข้อมูลและประเมิน
                    </p>
                </div>
            </div>
        );
    }

    const schedule = assignment.schedule;
    const submission = assignment.submission;
    const access = assignment.access_state;

    return (
        <div className="space-y-5">
            <section className="rounded-[2rem] border border-white/70 bg-white p-5 shadow-xl shadow-violet-950/5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaluationStatusBadge
                                status={assignment.evaluation?.status}
                                label={assignment.evaluation?.status_label}
                            />
                            <span className="inline-flex rounded-full bg-violet-50 px-2.5 py-1 text-xs font-black text-violet-700 ring-1 ring-inset ring-violet-200">
                                {assignment.member?.member_role_label}
                            </span>
                        </div>

                        <h2 className="mt-3 text-2xl font-black text-slate-900">
                            {assignment.teacher?.name}
                        </h2>
                        <p className="mt-1 text-sm font-semibold text-slate-500">
                            {[assignment.teacher?.position, assignment.teacher?.department_name]
                                .filter(Boolean)
                                .join(" · ") || "ไม่ระบุข้อมูลตำแหน่ง"}
                        </p>
                    </div>

                    <div className="rounded-2xl bg-violet-50 px-4 py-3 text-sm text-violet-700">
                        <p className="text-xs font-black text-violet-400">
                            ชุดคณะกรรมการ
                        </p>
                        <p className="mt-1 font-black">
                            {assignment.team?.name || "ไม่ระบุชุด"}
                        </p>
                    </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <InfoBox
                        icon={CalendarRange}
                        label="รอบนิเทศ"
                        value={`${assignment.cycle?.name || "-"} · ${assignment.cycle?.term_label || "-"}`}
                    />
                    <InfoBox
                        icon={Clock3}
                        label="ช่วงประเมิน"
                        value={`${formatThaiDate(assignment.cycle?.evaluation_start_date)} - ${formatThaiDate(assignment.cycle?.evaluation_end_date)}`}
                    />
                </div>
            </section>

            <section className="rounded-[2rem] border border-white/70 bg-white p-5 shadow-xl shadow-violet-950/5 sm:p-6">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
                        <BookOpenCheck size={21} />
                    </div>
                    <div>
                        <h3 className="text-lg font-black text-slate-800">
                            ข้อมูลการจัดการเรียนรู้
                        </h3>
                        <p className="text-sm text-slate-500">
                            ข้อมูลที่ครูส่งเพื่อประกอบการนิเทศ
                        </p>
                    </div>
                </div>

                <div className="mt-5 rounded-3xl bg-gradient-to-br from-violet-50 to-indigo-50 p-5">
                    <p className="text-base font-black text-violet-800">
                        {[schedule?.subject_code, schedule?.subject_name]
                            .filter(Boolean)
                            .join(" ") || "ไม่ระบุรายวิชา"}
                    </p>
                    <p className="mt-2 text-sm font-bold leading-6 text-violet-700">
                        {[
                            schedule?.group_name,
                            schedule?.day_label,
                            schedule?.period_label,
                            schedule?.room ? `ห้อง ${schedule.room}` : null,
                        ]
                            .filter(Boolean)
                            .join(" · ")}
                    </p>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <InfoBox
                        icon={GraduationCap}
                        label="หน่วยการเรียนรู้ที่"
                        value={submission?.lesson_unit_no}
                    />
                    <InfoBox
                        icon={ListChecks}
                        label="ชื่อหน่วยการเรียนรู้"
                        value={submission?.lesson_unit_title}
                    />
                </div>

                <div className="mt-3 rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-black text-slate-400">
                        ผลลัพธ์การเรียนรู้
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm font-semibold leading-7 text-slate-700">
                        {submission?.learning_outcomes || "-"}
                    </p>
                </div>

                <div className="mt-3 grid gap-3 lg:grid-cols-2">
                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4">
                        <p className="text-xs font-black text-indigo-500">เทคนิคหรือวิธีการสอนที่ใช้</p>
                        <p className="mt-2 whitespace-pre-wrap text-sm font-semibold leading-7 text-indigo-900">
                            {submission?.teaching_methods || "-"}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-sky-100 bg-sky-50 p-4">
                        <p className="text-xs font-black text-sky-500">สื่อและเครื่องมือที่ใช้</p>
                        <p className="mt-2 whitespace-pre-wrap text-sm font-semibold leading-7 text-sky-900">
                            {submission?.teaching_tools || "-"}
                        </p>
                    </div>
                </div>

                {submission?.additional_note ? (
                    <div className="mt-3 rounded-2xl bg-amber-50 p-4">
                        <p className="text-xs font-black text-amber-600">
                            หมายเหตุเพิ่มเติม
                        </p>
                        <p className="mt-2 whitespace-pre-wrap text-sm font-semibold leading-7 text-amber-900">
                            {submission.additional_note}
                        </p>
                    </div>
                ) : null}
            </section>

            <section className="rounded-[2rem] border border-white/70 bg-white p-5 shadow-xl shadow-violet-950/5 sm:p-6">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                        <FileText size={21} />
                    </div>
                    <div>
                        <h3 className="text-lg font-black text-slate-800">
                            เอกสารและคลิปการสอน
                        </h3>
                        <p className="text-sm text-slate-500">
                            เปิดดูผ่านระบบไฟล์ส่วนตัวของ Smart Care
                        </p>
                    </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <FileCard
                        icon={FileText}
                        label="แผนการสอน PDF"
                        file={submission?.lesson_plan}
                        meta={formatBytes(submission?.lesson_plan?.size)}
                    />
                    <FileCard
                        icon={PlaySquare}
                        label="คลิปการสอน"
                        file={submission?.video}
                        meta={
                            submission?.video?.is_external
                                ? `ลิงก์ภายนอก · ${videoProviderLabel(submission?.video?.provider)}`
                                : `${formatBytes(submission?.video?.size)} · ${formatDuration(submission?.video?.duration_seconds)}`
                        }
                    />
                </div>
            </section>

            <EvaluationFormPanel
                assignment={assignment}
                onRefresh={onRefresh}
                onDirtyChange={onDirtyChange}
                onRegisterSaveDraft={onRegisterSaveDraft}
                onSubmitted={onSubmitted}
            />

            <section className="rounded-[2rem] border border-white/70 bg-white p-5 shadow-xl shadow-violet-950/5 sm:p-6">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                        <UsersRound size={21} />
                    </div>
                    <div>
                        <h3 className="text-lg font-black text-slate-800">
                            คณะกรรมการประจำชุด
                        </h3>
                        <p className="text-sm text-slate-500">
                            รายชื่อบุคลากรตามคำสั่งแต่งตั้ง
                        </p>
                    </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {(assignment.committee_members || []).map((member) => (
                        <CommitteeMember key={member.id} member={member} />
                    ))}
                </div>
            </section>

            <section
                className={`rounded-3xl border p-4 ${
                    access?.can_evaluate
                        ? "border-emerald-200 bg-emerald-50"
                        : "border-slate-200 bg-slate-50"
                }`}
            >
                <div className="flex items-start gap-3">
                    <div
                        className={`mt-0.5 ${
                            access?.can_evaluate
                                ? "text-emerald-600"
                                : "text-slate-400"
                        }`}
                    >
                        {access?.can_evaluate ? (
                            <CheckCircle2 size={21} />
                        ) : access?.reason_code === "tracking_only" ? (
                            <ShieldCheck size={21} />
                        ) : (
                            <Info size={21} />
                        )}
                    </div>
                    <div>
                        <p
                            className={`text-sm font-black ${
                                access?.can_evaluate
                                    ? "text-emerald-800"
                                    : "text-slate-700"
                            }`}
                        >
                            {access?.can_evaluate
                                ? "รายการพร้อมสำหรับการประเมิน"
                                : "สถานะการเข้าถึงรายการ"}
                        </p>
                        <p className="mt-1 text-sm leading-6 text-slate-600">
                            {access?.message || "-"}
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}

function videoProviderLabel(provider) {
    return {
        youtube: "YouTube",
        google_drive: "Google Drive",
        onedrive: "OneDrive",
        other: "เว็บไซต์อื่น",
    }[provider] || "เว็บไซต์อื่น";
}
