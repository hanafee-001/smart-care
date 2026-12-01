import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import PageCard from "@/spa/components/user/PageCard";
import StudentGroupTabs from "@/spa/components/user/StudentGroupTabs";

const actionEndpoints = {
    enroll: ["post", "/api/teacher/enrollments/bulk-enroll"],
    drop: ["patch", "/api/teacher/enrollments/bulk-drop"],
    restore: ["patch", "/api/teacher/enrollments/bulk-restore"],
};

function getStudentEnrollmentStatus(studentId, detail) {
    const scheduleIds = detail?.class_schedule_ids || [];
    const enrollments = detail?.enrollments || [];

    if (!scheduleIds.length) {
        return "none";
    }

    const studentRecords = scheduleIds.map((scheduleId) =>
        enrollments.find(
            (item) =>
                String(item.student_id) === String(studentId) &&
                String(item.class_schedule_id) === String(scheduleId)
        )
    );

    // ห้ามบันทึกทับสถานะอื่น เช่น completed/cancelled/inactive
    if (studentRecords.some((record) =>
        record && !["studying", "dropped"].includes(record.enrollment_status_code)
    )) {
        return "other";
    }

    if (studentRecords.some((record) => record?.enrollment_status_code === "dropped")) {
        return "dropped";
    }

    if (studentRecords.every((record) =>
        record?.enrollment_status_code === "studying" && !record?.dropped_at
    )) {
        return "studying";
    }

    if (studentRecords.some(Boolean)) {
        return "partial";
    }

    return "none";
}

function StatusBadge({ status }) {
    const config = {
        none: ["ยังไม่ลงทะเบียน", "bg-slate-100 text-slate-600"],
        partial: ["ลงทะเบียนบางคาบ", "bg-amber-50 text-amber-700"],
        studying: ["ลงทะเบียนครบแล้ว", "bg-emerald-50 text-emerald-700"],
        dropped: ["ถอนแล้ว", "bg-yellow-50 text-yellow-700"],
        other: ["มีสถานะที่ต้องตรวจสอบ", "bg-blue-50 text-blue-700"],
    }[status] || ["-", "bg-slate-100 text-slate-600"];

    return (
        <span className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-bold ${config[1]}`}>
            {config[0]}
        </span>
    );
}

function OfferingCard({ offering, selected, onClick }) {
    const percentage = Math.max(0, Math.min(100, Number(offering.enrollment_progress) || 0));
    const completed = offering.enrollment_status === "completed";

    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={`rounded-2xl border p-4 text-left shadow-sm transition hover:shadow-md ${
                selected
                    ? "border-blue-500 bg-blue-50 ring-1 ring-blue-200"
                    : "border-slate-200 bg-white hover:border-blue-300"
            }`}
        >
            <div className="text-sm font-bold text-blue-700">
                {offering.subject_code || "-"}
            </div>
            <div className="mt-1 line-clamp-2 text-base font-bold text-slate-800">
                {offering.subject_name || "ไม่ระบุรายวิชา"}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                <span className={`rounded-full px-3 py-1 ${
                    completed ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"
                }`}>
                    {completed ? "ลงทะเบียนครบแล้ว" : "รอลงทะเบียน"}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">
                    {offering.enrolled_students}/{offering.total_students} คน
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">
                    เหลือ {offering.remaining_students} คน
                </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                    className={`h-full rounded-full ${completed ? "bg-green-500" : "bg-blue-500"}`}
                    style={{ width: `${percentage}%` }}
                />
            </div>
            <div className="mt-1 text-right text-xs text-slate-500">{percentage}%</div>
            <div className="mt-3 flex flex-wrap gap-1.5">
                {(offering.student_groups || []).map((group) => (
                    <span key={group.id} className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                        {group.short_name_th || group.name_th || group.group_code}
                    </span>
                ))}
            </div>
        </button>
    );
}

export default function TeachingEnrollmentView() {
    const [offerings, setOfferings] = useState([]);
    const [selectedSubjectId, setSelectedSubjectId] = useState(null);
    const [activeGroupId, setActiveGroupId] = useState(null);
    const [detail, setDetail] = useState(null);
    const [selectedStudentIds, setSelectedStudentIds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [detailLoading, setDetailLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [confirmAction, setConfirmAction] = useState(null);
    const [refreshTick, setRefreshTick] = useState(0);

    const selectedOffering = useMemo(() =>
        offerings.find((item) => String(item.subject_id) === String(selectedSubjectId)) || null,
        [offerings, selectedSubjectId]
    );

    useEffect(() => {
        let cancelled = false;
        setLoading(true);

        axios.get("/api/teacher/enrollments/teaching-offerings")
            .then(({ data }) => {
                if (cancelled) return;
                const next = data.offerings || [];
                setOfferings(next);
                setSelectedSubjectId((previous) =>
                    next.some((item) => String(item.subject_id) === String(previous))
                        ? previous
                        : (next[0]?.subject_id ?? null)
                );
            })
            .catch((err) => {
                if (!cancelled) setError(err.response?.data?.message || "ไม่สามารถโหลดรายวิชาที่สอนได้");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => { cancelled = true; };
    }, [refreshTick]);

    useEffect(() => {
        const groups = selectedOffering?.student_groups || [];
        setActiveGroupId((previous) =>
            groups.some((group) => String(group.id) === String(previous))
                ? previous
                : (groups[0]?.id ?? null)
        );
    }, [selectedOffering]);

    useEffect(() => {
        if (!selectedSubjectId || !activeGroupId) {
            setDetail(null);
            return;
        }

        let cancelled = false;
        setDetail(null);
        setDetailLoading(true);

        axios.get(`/api/teacher/enrollments/teaching-offerings/${selectedSubjectId}/groups/${activeGroupId}`)
            .then(({ data }) => {
                if (!cancelled) setDetail(data);
            })
            .catch((err) => {
                if (!cancelled) setError(err.response?.data?.message || "ไม่สามารถโหลดรายชื่อนักเรียนได้");
            })
            .finally(() => {
                if (!cancelled) setDetailLoading(false);
            });

        return () => { cancelled = true; };
    }, [selectedSubjectId, activeGroupId, refreshTick]);

    const students = detail?.students || [];
    const candidates = students.filter((student) =>
        ["none", "partial"].includes(getStudentEnrollmentStatus(student.id, detail))
    );

    function chooseSubject(subjectId) {
        setError("");
        setMessage("");
        setDetail(null);
        setSelectedStudentIds([]);
        setActiveGroupId(null);
        setSelectedSubjectId(subjectId);
    }

    function chooseGroup(groupId) {
        setError("");
        setMessage("");
        setDetail(null);
        setSelectedStudentIds([]);
        setActiveGroupId(groupId);
    }

    function toggleStudent(studentId) {
        setSelectedStudentIds((previous) =>
            previous.some((id) => String(id) === String(studentId))
                ? previous.filter((id) => String(id) !== String(studentId))
                : [...previous, studentId]
        );
    }

    async function runAction(action, studentIds) {
        if (saving || !detail || !studentIds.length || !activeGroupId) return;
        const [method, endpoint] = actionEndpoints[action] || [];
        if (!method) return;

        setSaving(true);
        setError("");
        setMessage("");

        try {
            const { data } = await axios[method](endpoint, {
                student_group_id: activeGroupId,
                student_ids: studentIds,
                class_schedule_ids: detail.class_schedule_ids,
                // เฉพาะโหมดผู้สอน: ลงทะเบียนเฉพาะแถวที่ไม่มี ไม่เปลี่ยน dropped
                ...(action === "enroll" ? { only_missing: true } : {}),
            });
            setMessage(data.message || "ดำเนินการเรียบร้อยแล้ว");
            setConfirmAction(null);
            setSelectedStudentIds([]);
            setRefreshTick((value) => value + 1);
        } catch (err) {
            setError(err.response?.data?.message || "ดำเนินการไม่สำเร็จ");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="space-y-5">
            {error && (
                <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                    {error}
                </div>
            )}
            {message && (
                <div role="status" className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-700">
                    {message}
                </div>
            )}

            <PageCard
                title="รายวิชาจากตารางสอนของฉัน"
                description="แสดงเฉพาะรายวิชาที่ได้รับมอบหมายให้สอนในภาคเรียนปัจจุบัน ไม่ต้องเลือกครูผู้สอน"
            >
                {loading && !offerings.length ? (
                    <div className="py-8 text-center text-sm text-slate-500">กำลังโหลดรายวิชา...</div>
                ) : !offerings.length ? (
                    <div className="py-8 text-center text-sm text-slate-500">ไม่พบรายวิชาที่สอนในภาคเรียนปัจจุบัน</div>
                ) : (
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {offerings.map((offering) => (
                            <OfferingCard
                                key={offering.key}
                                offering={offering}
                                selected={String(offering.subject_id) === String(selectedSubjectId)}
                                onClick={() => chooseSubject(offering.subject_id)}
                            />
                        ))}
                    </div>
                )}
            </PageCard>

            {selectedOffering && (
                <PageCard
                    title="กลุ่มเรียนในรายวิชาที่เลือก"
                    description={`${selectedOffering.subject_code || "-"} ${selectedOffering.subject_name || ""}`}
                >
                    <StudentGroupTabs
                        groups={selectedOffering.student_groups || []}
                        selectedGroupId={activeGroupId}
                        onSelectGroup={chooseGroup}
                        loading={detailLoading}
                    />
                </PageCard>
            )}

            {selectedOffering && activeGroupId && (
                <PageCard
                    title="จัดการลงทะเบียนนักเรียน"
                    description="เลือกรายบุคคล หรือลงทะเบียนนักเรียนที่ยังไม่ครบทั้งกลุ่ม"
                >
                    {detailLoading ? (
                        <div className="py-8 text-center text-sm text-slate-500">กำลังโหลดรายชื่อนักเรียน...</div>
                    ) : !detail ? (
                        <div className="py-8 text-center text-sm text-slate-500">ไม่สามารถแสดงรายชื่อนักเรียนในกลุ่มนี้ได้</div>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="text-sm font-bold text-slate-700">
                                    นักเรียน {students.length} คน · ยังลงทะเบียนไม่ครบ {candidates.length} คน
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        disabled={saving || !candidates.length}
                                        onClick={() => setSelectedStudentIds(candidates.map((student) => student.id))}
                                        className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                    >
                                        เลือกที่ยังไม่ครบ
                                    </button>
                                    <button
                                        type="button"
                                        disabled={saving || !selectedStudentIds.length}
                                        onClick={() => setSelectedStudentIds([])}
                                        className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200 disabled:opacity-50"
                                    >
                                        ล้างการเลือก
                                    </button>
                                    <button
                                        type="button"
                                        disabled={saving || !selectedStudentIds.length}
                                        onClick={() => runAction("enroll", selectedStudentIds)}
                                        className="rounded-xl bg-blue-600 px-3 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-slate-300"
                                    >
                                        ลงทะเบียนที่เลือก ({selectedStudentIds.length})
                                    </button>
                                    <button
                                        type="button"
                                        disabled={saving || !candidates.length}
                                        onClick={() => runAction("enroll", candidates.map((student) => student.id))}
                                        className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:bg-slate-300"
                                    >
                                        ลงทะเบียนทั้งกลุ่ม ({candidates.length})
                                    </button>
                                </div>
                            </div>

                            {!students.length ? (
                                <div className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                                    ไม่พบนักเรียนที่ใช้งานในกลุ่มนี้
                                </div>
                            ) : (
                                <div className="hidden overflow-x-auto rounded-xl border border-slate-100 md:block">
                                    <table className="w-full min-w-[660px] border-collapse text-sm">
                                        <thead>
                                            <tr className="border-b bg-slate-50 text-left text-slate-600">
                                                <th className="px-3 py-3">เลือก</th>
                                                <th className="px-3 py-3">รหัสนักเรียน</th>
                                                <th className="px-3 py-3">ชื่อ-สกุล</th>
                                                <th className="px-3 py-3">สถานะ</th>
                                                <th className="px-3 py-3 text-right">จัดการ</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {students.map((student) => {
                                                const status = getStudentEnrollmentStatus(student.id, detail);
                                                const mayEnroll = ["none", "partial"].includes(status);
                                                const checked = selectedStudentIds.some((id) => String(id) === String(student.id));
                                                return (
                                                    <tr key={student.id} className="border-b last:border-0 hover:bg-slate-50">
                                                        <td className="px-3 py-3">
                                                            <input
                                                                type="checkbox"
                                                                aria-label={`เลือก ${student.full_name}`}
                                                                checked={checked}
                                                                disabled={saving || !mayEnroll}
                                                                onChange={() => toggleStudent(student.id)}
                                                                className="h-4 w-4 accent-blue-600"
                                                            />
                                                        </td>
                                                        <td className="px-3 py-3 font-bold text-slate-700">{student.student_code}</td>
                                                        <td className="px-3 py-3 font-semibold text-slate-700">{student.full_name}</td>
                                                        <td className="px-3 py-3"><StatusBadge status={status} /></td>
                                                        <td className="px-3 py-3 text-right">
                                                            {mayEnroll && (
                                                                <button
                                                                    type="button"
                                                                    disabled={saving}
                                                                    onClick={() => runAction("enroll", [student.id])}
                                                                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                                                                >
                                                                    ลงทะเบียน
                                                                </button>
                                                            )}
                                                            {status === "studying" && (
                                                                <button
                                                                    type="button"
                                                                    disabled={saving}
                                                                    onClick={() => setConfirmAction({
                                                                        action: "drop",
                                                                        studentId: student.id,
                                                                        name: student.full_name,
                                                                    })}
                                                                    className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-600 disabled:opacity-50"
                                                                >
                                                                    ถอน
                                                                </button>
                                                            )}
                                                            {status === "dropped" && (
                                                                <button
                                                                    type="button"
                                                                    disabled={saving}
                                                                    onClick={() => setConfirmAction({
                                                                        action: "restore",
                                                                        studentId: student.id,
                                                                        name: student.full_name,
                                                                    })}
                                                                    className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                                                                >
                                                                    คืนสถานะ
                                                                </button>
                                                            )}
                                                            {status === "other" && <span className="text-xs text-slate-500">ติดต่อผู้ดูแลระบบ</span>}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                            {students.length > 0 && (
                                <div className="space-y-3 md:hidden">
                                    {students.map((student) => {
                                        const status = getStudentEnrollmentStatus(student.id, detail);
                                        const mayEnroll = ["none", "partial"].includes(status);
                                        const checked = selectedStudentIds.some((id) => String(id) === String(student.id));
                                        return (
                                            <div key={student.id} className="rounded-xl border border-slate-200 bg-white p-3">
                                                <div className="flex items-start gap-3">
                                                    <input
                                                        type="checkbox"
                                                        aria-label={`เลือก ${student.full_name}`}
                                                        checked={checked}
                                                        disabled={saving || !mayEnroll}
                                                        onChange={() => toggleStudent(student.id)}
                                                        className="mt-1 h-5 w-5 shrink-0 accent-blue-600"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="font-bold text-slate-800">{student.full_name}</div>
                                                        <div className="text-xs text-slate-500">{student.student_code}</div>
                                                        <div className="mt-2"><StatusBadge status={status} /></div>
                                                    </div>
                                                </div>
                                                <div className="mt-3 flex justify-end gap-2">
                                                    {mayEnroll && (
                                                        <button type="button" disabled={saving}
                                                            onClick={() => runAction("enroll", [student.id])}
                                                            className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                                                            ลงทะเบียน
                                                        </button>
                                                    )}
                                                    {status === "studying" && (
                                                        <button type="button" disabled={saving}
                                                            onClick={() => setConfirmAction({ action: "drop", studentId: student.id, name: student.full_name })}
                                                            className="rounded-lg bg-red-500 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                                                            ถอน
                                                        </button>
                                                    )}
                                                    {status === "dropped" && (
                                                        <button type="button" disabled={saving}
                                                            onClick={() => setConfirmAction({ action: "restore", studentId: student.id, name: student.full_name })}
                                                            className="rounded-lg bg-slate-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                                                            คืนสถานะ
                                                        </button>
                                                    )}
                                                    {status === "other" && <span className="text-xs text-slate-500">ติดต่อผู้ดูแลระบบ</span>}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                            <p className="text-xs text-slate-500">
                                ลงทะเบียนเฉพาะคาบที่ยังขาด และไม่คืนสถานะรายการที่ถอนแล้วโดยอัตโนมัติ
                                หากต้องการคืนสถานะ ให้ใช้ปุ่ม “คืนสถานะ” ของนักเรียนคนนั้น
                            </p>
                        </div>
                    )}
                </PageCard>
            )}
            {confirmAction && (
                <div
                    role="presentation"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                >
                    <div role="dialog" aria-modal="true" aria-labelledby="teaching-enrollment-confirm-title"
                        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
                        <h3 id="teaching-enrollment-confirm-title" className="text-lg font-bold text-slate-800">
                            {confirmAction.action === "drop" ? "ยืนยันการถอนรายวิชา" : "ยืนยันการคืนสถานะ"}
                        </h3>
                        <p className="mt-2 text-sm text-slate-600">
                            {confirmAction.action === "drop"
                                ? `ต้องการถอนการลงทะเบียนของ ${confirmAction.name} ในรายวิชานี้หรือไม่?`
                                : `ต้องการคืนสถานะการลงทะเบียนของ ${confirmAction.name} หรือไม่?`}
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <button type="button" disabled={saving}
                                onClick={() => setConfirmAction(null)}
                                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700">
                                ยกเลิก
                            </button>
                            <button type="button" disabled={saving}
                                onClick={() => runAction(confirmAction.action, [confirmAction.studentId])}
                                className={`rounded-xl px-4 py-2 text-sm font-bold text-white disabled:opacity-50 ${
                                    confirmAction.action === "drop" ? "bg-red-600" : "bg-blue-600"
                                }`}>
                                {saving ? "กำลังบันทึก..." : "ยืนยัน"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
