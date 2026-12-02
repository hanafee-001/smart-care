import { useEffect, useState } from "react";
import axios from "axios";
import { useSearchParams } from "react-router-dom";
import {
    AlertTriangle,
    ArrowLeft,
    BookOpen,
    ChevronRight,
    Loader2,
    UserRound,
} from "lucide-react";

const statusTone = {
    absent: "bg-red-50 text-red-700 ring-red-100",
    late: "bg-amber-50 text-amber-700 ring-amber-100",
    personal_leave: "bg-blue-50 text-blue-700 ring-blue-100",
    sick_leave: "bg-cyan-50 text-cyan-700 ring-cyan-100",
};

export default function GuardianAttendanceIndex() {
    const [searchParams, setSearchParams] = useSearchParams();

    const studentId = searchParams.get("student_id");
    const subjectId = searchParams.get("subject_id");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [data, setData] = useState(null);

    useEffect(() => {
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [studentId, subjectId]);

    async function loadData() {
        try {
            setLoading(true);
            setError("");

            const response = await axios.get("/api/guardian/attendance", {
                params: {
                    student_id: studentId || undefined,
                    subject_id: subjectId || undefined,
                },
            });

            setData(response.data);

            if (
                studentId &&
                !subjectId &&
                response.data?.selected_subject_id
            ) {
                setSearchParams(
                    {
                        student_id: studentId,
                        subject_id: response.data.selected_subject_id,
                    },
                    { replace: true }
                );
            }
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    "ไม่สามารถโหลดข้อมูลการเข้าเรียนของบุตรหลานได้"
            );
        } finally {
            setLoading(false);
        }
    }

    function openStudent(studentId, subjectId = null) {
        const next = { student_id: studentId };

        if (subjectId) {
            next.subject_id = subjectId;
        }

        setSearchParams(next);
    }

    function selectSubject(nextSubjectId) {
        if (!studentId) return;

        setSearchParams({
            student_id: studentId,
            subject_id: nextSubjectId,
        });
    }

    if (loading) {
        return (
            <div className="p-4 pb-24">
                <div className="flex items-center justify-center gap-2 rounded-3xl bg-white p-8 text-sm font-bold text-slate-500 shadow-xl">
                    <Loader2 className="animate-spin" size={18} />
                    กำลังโหลดข้อมูลการเข้าเรียน
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-4 pb-24">
                <div className="rounded-3xl bg-red-50 p-6 text-sm font-bold text-red-700 shadow-xl">
                    {error}
                </div>
            </div>
        );
    }

    const children = data?.children || [];
    const subjects = data?.subjects || [];
    const student = data?.student;
    const summary = data?.summary;
    const records = data?.records || [];

    return (
        <div className="space-y-4 p-4 pb-24">
            <div className="rounded-3xl bg-gradient-to-r from-violet-600 to-fuchsia-500 p-5 text-white shadow-xl">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <div className="text-sm font-medium text-white/80">
                            ภาคเรียน {data?.term?.display_name || "-"}
                        </div>
                        <h1 className="mt-1 text-2xl font-black">
                            การเข้าเรียนของบุตรหลาน
                        </h1>
                        <p className="mt-1 text-sm text-white/85">
                            สำหรับผู้ปกครอง ใช้ติดตามประวัติขาด สาย ลากิจ และลาป่วยของนักเรียนในความปกครอง
                        </p>
                    </div>

                    {student && (
                        <button
                            type="button"
                            onClick={() => setSearchParams({})}
                            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/15 px-4 py-2 text-sm font-bold text-white transition hover:bg-white/25"
                        >
                            <ArrowLeft size={16} />
                            กลับรายชื่อนักเรียน
                        </button>
                    )}
                </div>
            </div>

            {!student ? (
                <ChildrenList items={children} onOpenStudent={openStudent} />
            ) : (
                <>
                    <StudentSummary student={student} summary={summary} />

                    <SubjectTabs
                        subjects={subjects}
                        selectedSubjectId={Number(data?.selected_subject_id)}
                        onSelect={selectSubject}
                    />

                    <AttendanceHistory records={records} summary={summary} />
                </>
            )}
        </div>
    );
}

function ChildrenList({ items, onOpenStudent }) {
    return (
        <div className="rounded-3xl bg-white p-5 shadow-xl">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h2 className="text-lg font-black text-slate-800">
                        นักเรียนในความปกครอง
                    </h2>
                    <p className="text-sm text-slate-500">
                        กดที่รหัสหรือชื่อเพื่อดูประวัติการเข้าเรียนรายวิชา
                    </p>
                </div>
            </div>

            {items.length === 0 ? (
                <div className="mt-4 rounded-2xl bg-slate-50 p-5 text-sm font-bold text-slate-500">
                    ยังไม่พบนักเรียนในความปกครองของบัญชีนี้
                </div>
            ) : (
                <>
                    <div className="mt-4 space-y-3 md:hidden">
                        {items.map((item) => (
                            <button
                                key={item.student_id}
                                type="button"
                                onClick={() => openBestSubject(item, onOpenStudent)}
                                className="w-full rounded-2xl border border-slate-100 bg-white p-4 text-left shadow-sm transition hover:bg-violet-50 hover:ring-1 hover:ring-violet-100"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="text-xs font-bold text-slate-400">
                                            {item.student_code}
                                        </div>
                                        <div className="mt-1 line-clamp-1 text-base font-black text-slate-800">
                                            {item.full_name}
                                        </div>
                                        <div className="mt-1 text-sm text-slate-500">
                                            กลุ่ม {item.group_name || item.group_code || "-"}
                                        </div>
                                    </div>

                                    <ChevronRight className="shrink-0 text-slate-300" size={20} />
                                </div>

                                <div className="mt-3 rounded-2xl bg-slate-50 p-3">
                                    <div className="text-xs font-bold text-slate-400">
                                        รายวิชาที่ควรติดตามมากสุด
                                    </div>
                                    <div className="mt-1 text-sm font-bold text-slate-700">
                                        {item.subject_id
                                            ? `${item.subject_code || ""} ${item.subject_name || ""}`
                                            : "ยังไม่มีรายการขาด/สาย/ลา"}
                                    </div>
                                </div>

                                <div className="mt-3 flex items-center justify-between">
                                    <span className="text-xs font-bold text-slate-500">
                                        ขาดเทียบเท่าสูงสุด
                                    </span>
                                    <span className="rounded-full bg-red-50 px-3 py-1 text-sm font-black text-red-700">
                                        {item.absence_score_label} ครั้ง
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>

                    <div className="mt-4 hidden overflow-x-auto md:block">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="border-b bg-slate-50 text-left text-sm text-slate-600">
                                    <th className="p-3">รหัส</th>
                                    <th className="p-3">ชื่อ-สกุล</th>
                                    <th className="p-3">กลุ่ม</th>
                                    <th className="p-3">รายวิชาที่ควรติดตาม</th>
                                    <th className="p-3 text-center">ขาดเทียบเท่า</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr
                                        key={item.student_id}
                                        className="border-b text-sm transition hover:bg-violet-50"
                                    >
                                        <td className="p-3">
                                            <button
                                                type="button"
                                                onClick={() => openBestSubject(item, onOpenStudent)}
                                                className="font-bold text-violet-700 hover:underline"
                                            >
                                                {item.student_code}
                                            </button>
                                        </td>
                                        <td className="p-3">
                                            <button
                                                type="button"
                                                onClick={() => openBestSubject(item, onOpenStudent)}
                                                className="font-black text-slate-800 hover:text-violet-700 hover:underline"
                                            >
                                                {item.full_name}
                                            </button>
                                        </td>
                                        <td className="p-3 text-slate-600">
                                            {item.group_name || item.group_code || "-"}
                                        </td>
                                        <td className="p-3 text-slate-700">
                                            {item.subject_id
                                                ? `${item.subject_code || ""} ${item.subject_name || ""}`
                                                : "-"}
                                        </td>
                                        <td className="p-3 text-center">
                                            <span className="rounded-full bg-red-50 px-3 py-1 font-black text-red-700">
                                                {item.absence_score_label}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
}

function openBestSubject(item, onOpenStudent) {
    onOpenStudent(item.student_id, item.subject_id || null);
}

function StudentSummary({ student, summary }) {
    return (
        <div className="rounded-3xl bg-white p-5 shadow-xl">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-violet-50 text-violet-600">
                        {student.photo_url ? (
                            <img
                                src={student.photo_url}
                                alt={student.full_name}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <UserRound size={30} />
                        )}
                    </div>

                    <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-400">
                            {student.student_code}
                        </div>
                        <h2 className="mt-1 text-xl font-black text-slate-800">
                            {student.full_name}
                        </h2>
                        <p className="text-sm text-slate-500">
                            กลุ่ม {student.group_name || student.group_code || "-"}
                        </p>
                    </div>
                </div>

                {summary && (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:min-w-[28rem]">
                        <MiniStat label="ขาดเทียบเท่า" value={summary.absence_score_label} tone="red" />
                        <MiniStat label="ขาด" value={summary.absent_count} />
                        <MiniStat label="ลาป่วย/ลากิจ" value={(summary.personal_leave_count || 0) + (summary.sick_leave_count || 0)} />
                        <MiniStat label="สาย" value={summary.late_count} />
                    </div>
                )}
            </div>
        </div>
    );
}

function SubjectTabs({ subjects, selectedSubjectId, onSelect }) {
    if (subjects.length === 0) {
        return (
            <div className="rounded-3xl bg-white p-5 text-sm text-slate-500 shadow-xl">
                ยังไม่มีประวัติขาด/สาย/ลาในภาคเรียนนี้
            </div>
        );
    }

    return (
        <div className="rounded-3xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center gap-2">
                <BookOpen size={18} className="text-violet-600" />
                <h3 className="text-base font-black text-slate-800">
                    รายวิชา
                </h3>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
                {subjects.map((subject) => {
                    const active = Number(subject.subject_id) === Number(selectedSubjectId);

                    return (
                        <button
                            key={subject.subject_id}
                            type="button"
                            onClick={() => onSelect(subject.subject_id)}
                            className={`min-w-[14rem] rounded-2xl border px-4 py-3 text-left transition ${
                                active
                                    ? "border-violet-400 bg-violet-50 text-violet-800 shadow-sm"
                                    : "border-slate-100 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                        >
                            <div className="line-clamp-1 text-sm font-black">
                                {subject.subject_code} {subject.subject_name}
                            </div>
                            <div className="mt-1 text-xs font-bold">
                                ขาดเทียบเท่า {subject.absence_score_label} ครั้ง
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function AttendanceHistory({ records, summary }) {
    return (
        <div className="rounded-3xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h3 className="text-lg font-black text-slate-800">
                        ประวัติการเข้าเรียน
                    </h3>
                    <p className="text-sm text-slate-500">
                        แสดงเฉพาะรายการที่มีผลเป็น ขาด / สาย / ลากิจ / ลาป่วย
                    </p>
                </div>

                {summary && summary.absence_score >= 3 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-black text-red-700">
                        <AlertTriangle size={14} />
                        ถึงเกณฑ์ติดตาม
                    </span>
                )}
            </div>

            {records.length === 0 ? (
                <div className="mt-4 rounded-2xl bg-slate-50 p-5 text-sm text-slate-500">
                    ยังไม่มีประวัติในรายวิชานี้
                </div>
            ) : (
                <div className="mt-4 space-y-2">
                    {records.map((record) => (
                        <div
                            key={record.id}
                            className="rounded-2xl border border-slate-100 p-4"
                        >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <div className="text-sm font-black text-slate-800">
                                        {record.session_date_th} · {record.period_label}
                                    </div>
                                    <div className="mt-1 text-xs text-slate-400">
                                        ครูผู้สอน: {record.teacher_name || "-"}
                                    </div>
                                </div>

                                <span
                                    className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-black ring-1 ${
                                        statusTone[record.attendance_status] ||
                                        "bg-slate-50 text-slate-600 ring-slate-100"
                                    }`}
                                >
                                    {record.status_label}
                                    {record.status_weight > 0
                                        ? ` · ${record.status_weight} ครั้ง`
                                        : ""}
                                </span>
                            </div>

                            {record.remark && (
                                <div className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">
                                    {record.remark}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function MiniStat({ label, value, tone = "slate" }) {
    const toneClass =
        tone === "red"
            ? "bg-red-50 text-red-700"
            : "bg-slate-50 text-slate-700";

    return (
        <div className={`rounded-2xl px-4 py-3 text-center ${toneClass}`}>
            <div className="text-xl font-black">{value ?? 0}</div>
            <div className="mt-1 text-xs font-bold opacity-70">{label}</div>
        </div>
    );
}
