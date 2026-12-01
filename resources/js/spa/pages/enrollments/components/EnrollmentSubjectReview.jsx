import { useState } from "react";
export default function EnrollmentSubjectReview({
    students = [],
    classSchedules = [],
    enrollments = [],
    activeSubjectId,
    onSelectSubject,
    saving = false,
    onEnrollStudents,
    onDropStudents,
    onRestoreStudents,
}) {
    const activeSubject =
        classSchedules.find((item) => item.subject_id === activeSubjectId) ||
        classSchedules[0] ||
        null;

    const scheduleIds = activeSubject?.schedule_ids || [];

    const [selectedStudentIds, setSelectedStudentIds] = useState([]);

    function getEnrollment(studentId) {
        return enrollments.find(
            (item) =>
                item.student_id === studentId &&
                scheduleIds.includes(item.class_schedule_id)
        );
    }

    function toggleStudent(studentId) {
        setSelectedStudentIds((prev) =>
            prev.includes(studentId)
                ? prev.filter((id) => id !== studentId)
                : [...prev, studentId]
        );
    }

    function selectAll() {
        setSelectedStudentIds(students.map((student) => student.id));
    }

    function clearSelected() {
        setSelectedStudentIds([]);
    }

    if (!activeSubject) {
        return (
            <div className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-sm font-bold text-slate-500">
                ไม่พบรายวิชาในภาคเรียนนี้
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div
                id="spa-enrollment-review-panel"
                className="scroll-mt-24 rounded-2xl border border-slate-100 bg-white shadow-sm"
            >
                <div className="flex flex-col gap-4 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">
                            {activeSubject.subject_code}{" "}
                            {activeSubject.subject_name}
                        </h3>

                        <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold text-slate-600">
                            <span className="rounded-full bg-slate-100 px-3 py-1">
                                {activeSubject.period_label}
                            </span>
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-700">
                                {activeSubject.enrolled_count}/
                                {activeSubject.total_students} คน
                            </span>
                        </div>
                    </div>

                    <div
                        id="spa-enrollment-review-action-bar"
                        className="scroll-mt-24 grid grid-cols-2 gap-2 md:flex md:flex-wrap"
                    >
                        <button
                            type="button"
                            onClick={selectAll}
                            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
                        >
                            เลือกทั้งหมด
                        </button>

                        <button
                            type="button"
                            onClick={clearSelected}
                            className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-500 hover:bg-slate-200"
                        >
                            ยกเลิกเลือก
                        </button>

                        <button
                            type="button"
                            disabled={saving || selectedStudentIds.length === 0}
                            onClick={() =>
                                onEnrollStudents(selectedStudentIds, scheduleIds)
                            }
                            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-slate-300"
                        >
                            ลงทะเบียนที่เลือก ({selectedStudentIds.length})
                        </button>

                        <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                                onEnrollStudents(
                                    students.map((student) => student.id),
                                    scheduleIds
                                )
                            }
                            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:bg-slate-300"
                        >
                            ลงทะเบียนทั้งกลุ่ม
                        </button>
                    </div>
                </div>

                <div className="border-b border-slate-100 px-4 pt-4">
                    <div className="flex gap-2 overflow-x-auto">
                        {classSchedules.map((schedule) => {
                            const active =
                                schedule.subject_id === activeSubject.subject_id;

                            return (
                                <button
                                    key={schedule.subject_id}
                                    type="button"
                                    onClick={() => {
                                        clearSelected();
                                        onSelectSubject(schedule.subject_id);
                                    }}
                                    className={`shrink-0 rounded-t-2xl px-4 py-3 text-sm font-bold ${
                                        active
                                            ? "bg-blue-600 text-white"
                                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                    }`}
                                >
                                    {schedule.subject_code} {schedule.subject_name}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="p-4">
                    <div className="mb-3 text-sm font-bold text-slate-700">
                        รายชื่อนักเรียน:{" "}
                        {activeSubject.subject_name}
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="border-b bg-slate-50 text-left text-slate-600">
                                    <th className="px-4 py-3">เลือก</th>
                                    <th className="px-4 py-3">รหัสนักเรียน</th>
                                    <th className="px-4 py-3">ชื่อ-สกุล</th>
                                    <th className="px-4 py-3">สถานะ</th>
                                    <th className="px-4 py-3">ประเภท</th>
                                    <th className="px-4 py-3 text-right">
                                        จัดการ
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {students.map((student) => {
                                    const enrollment = getEnrollment(student.id);
                                    const checked =
                                        selectedStudentIds.includes(student.id);

                                    const statusCode =
                                        enrollment?.enrollment_status_code ||
                                        "none";

                                    return (
                                        <tr
                                            key={student.id}
                                            className="border-b hover:bg-slate-50"
                                        >
                                            <td className="px-4 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() =>
                                                        toggleStudent(student.id)
                                                    }
                                                    className="h-4 w-4"
                                                />
                                            </td>

                                            <td className="px-4 py-3 font-bold text-slate-700">
                                                {student.student_code}
                                            </td>

                                            <td className="px-4 py-3 font-semibold text-slate-700">
                                                {student.full_name}
                                            </td>

                                            <td className="px-4 py-3">
                                                <StatusBadge
                                                    code={statusCode}
                                                    label={
                                                        enrollment?.enrollment_status_name ||
                                                        "ยังไม่ลงทะเบียน"
                                                    }
                                                />
                                            </td>

                                            <td className="px-4 py-3">
                                                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                                                    {enrollment?.enrollment_type_name ||
                                                        "-"}
                                                </span>
                                            </td>

                                            <td className="px-4 py-3">
                                                <div className="flex justify-end gap-2">
                                                    {!enrollment && (
                                                        <button
                                                            type="button"
                                                            disabled={saving}
                                                            onClick={() =>
                                                                onEnrollStudents(
                                                                    [student.id],
                                                                    scheduleIds
                                                                )
                                                            }
                                                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:bg-slate-300"
                                                        >
                                                            ลง
                                                        </button>
                                                    )}

                                                    {statusCode ===
                                                        "studying" && (
                                                        <button
                                                            type="button"
                                                            disabled={saving}
                                                            onClick={() =>
                                                                onDropStudents(
                                                                    [student.id],
                                                                    scheduleIds
                                                                )
                                                            }
                                                            className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-600 disabled:bg-slate-300"
                                                        >
                                                            ถอน
                                                        </button>
                                                    )}

                                                    {statusCode === "dropped" && (
                                                        <button
                                                            type="button"
                                                            disabled={saving}
                                                            onClick={() =>
                                                                onRestoreStudents(
                                                                    [student.id],
                                                                    scheduleIds
                                                                )
                                                            }
                                                            className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:bg-slate-300"
                                                        >
                                                            คืน
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {selectedStudentIds.length > 0 && (
                        <div className="mt-4 flex flex-wrap justify-end gap-2">
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() =>
                                    onDropStudents(selectedStudentIds, scheduleIds)
                                }
                                className="rounded-xl bg-red-500 px-4 py-2 text-sm font-bold text-white hover:bg-red-600 disabled:bg-slate-300"
                            >
                                ถอนที่เลือก
                            </button>

                            <button
                                type="button"
                                disabled={saving}
                                onClick={() =>
                                    onRestoreStudents(
                                        selectedStudentIds,
                                        scheduleIds
                                    )
                                }
                                className="rounded-xl bg-slate-700 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:bg-slate-300"
                            >
                                คืนสถานะที่เลือก
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function StatusBadge({ code, label }) {
    const className =
        {
            studying: "bg-green-50 text-green-700",
            dropped: "bg-yellow-50 text-yellow-700",
            cancelled: "bg-red-50 text-red-700",
            completed: "bg-blue-50 text-blue-700",
            inactive: "bg-slate-100 text-slate-500",
            none: "bg-slate-100 text-slate-500",
        }[code] || "bg-slate-100 text-slate-500";

    return (
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${className}`}>
            {label}
        </span>
    );
}