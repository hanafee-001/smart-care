import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import PageHeader from "@/spa/components/user/PageHeader";
import PageCard from "@/spa/components/user/PageCard";
import StudentGroupTabs from "@/spa/components/user/StudentGroupTabs";

import EnrollmentStudentPanel from "./components/EnrollmentStudentPanel";
import EnrollmentSubjectPanel from "./components/EnrollmentSubjectPanel";
import EnrollmentActionBar from "./components/EnrollmentActionBar";
import EnrollmentSubjectReview from "./components/EnrollmentSubjectReview";
import TeachingEnrollmentView from "./components/TeachingEnrollmentView";
import EnrollmentModeTabs from "./components/EnrollmentModeTabs";

export default function EnrollmentIndex() {
    const [loading, setLoading] = useState(true);
    const [groupLoading, setGroupLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [currentTerm, setCurrentTerm] = useState(null);
    const [groups, setGroups] = useState([]);
    const [activeGroupId, setActiveGroupId] = useState(null);

    const [students, setStudents] = useState([]);
    const [classSchedules, setClassSchedules] = useState([]);
    const [enrollments, setEnrollments] = useState([]);

    const [selectedStudentIds, setSelectedStudentIds] = useState([]);
    const [selectedScheduleIds, setSelectedScheduleIds] = useState([]);

    // โหมดเดิมเป็นค่าเริ่มต้น เพื่อรักษา UX ของครูที่ปรึกษา
    const [accessMode, setAccessMode] = useState("advisor");
    const [viewMode, setViewMode] = useState("student");
    const [activeSubjectId, setActiveSubjectId] = useState(null);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const activeGroup = useMemo(() => {
        return groups.find((group) => group.id === activeGroupId) || null;
    }, [groups, activeGroupId]);

    useEffect(() => {
        loadInitialData();
    }, []);

    useEffect(() => {
        if (activeGroupId) {
            loadGroupData(activeGroupId);
        }
    }, [activeGroupId]);

    function scrollToElementByIds(ids = [], delay = 120) {
        window.setTimeout(() => {
            const target = ids
                .map((id) => document.getElementById(id))
                .find(Boolean);

            target?.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
        }, delay);
    }

    function scrollToStudentEnrollmentArea() {
        scrollToElementByIds([
            "spa-enrollment-action-bar",
            "spa-enrollment-student-panel",
        ]);
    }

    function scrollToSubjectReviewArea() {
        scrollToElementByIds([
            "spa-enrollment-review-panel",
            "spa-enrollment-review-action-bar",
        ]);
    }

    function changeViewMode(mode) {
        setViewMode(mode);

        if (mode === "student") {
            scrollToStudentEnrollmentArea();
            return;
        }

        if (mode === "subject") {
            scrollToSubjectReviewArea();
        }
    }

    async function loadInitialData() {
        setLoading(true);
        setError("");
        setMessage("");

        try {
            const response = await axios.get("/api/teacher/enrollments");

            const advisorGroups = response.data.advisor_groups || [];

            setCurrentTerm(response.data.current_term);
            setGroups(advisorGroups);

            if (advisorGroups.length > 0) {
                setActiveGroupId(advisorGroups[0].id);
            } else {
                // ครูผู้สอนที่ไม่ได้เป็นที่ปรึกษายังเข้ามาลงทะเบียนได้
                setActiveGroupId(null);
                setAccessMode("teaching");
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "ไม่สามารถโหลดข้อมูลเริ่มต้นได้"
            );
        } finally {
            setLoading(false);
        }
    }

    async function loadGroupData(groupId) {
        setGroupLoading(true);
        setError("");
        setMessage("");
        setSelectedStudentIds([]);
        setSelectedScheduleIds([]);

        try {
            const response = await axios.get(
                `/api/teacher/enrollments/groups/${groupId}`
            );

            const schedules = response.data.class_schedules || [];

            setStudents(response.data.students || []);
            setClassSchedules(schedules);
            setEnrollments(response.data.enrollments || []);
            setActiveSubjectId(schedules[0]?.subject_id || null);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "ไม่สามารถโหลดข้อมูลกลุ่มเรียนได้"
            );
        } finally {
            setGroupLoading(false);
        }
    }

    function toggleStudent(studentId) {
        setSelectedStudentIds((prev) =>
            prev.includes(studentId)
                ? prev.filter((id) => id !== studentId)
                : [...prev, studentId]
        );
    }

    function toggleSchedule(schedule) {
        const scheduleIds = schedule.schedule_ids || [];

        const allSelected = scheduleIds.every((id) =>
            selectedScheduleIds.includes(id)
        );

        setSelectedScheduleIds((prev) => {
            if (allSelected) {
                return prev.filter((id) => !scheduleIds.includes(id));
            }

            return Array.from(new Set([...prev, ...scheduleIds]));
        });

        scrollToStudentEnrollmentArea();
    }

    function selectAllStudents() {
        setSelectedStudentIds(students.map((student) => student.id));
    }

    function clearStudents() {
        setSelectedStudentIds([]);
    }

    function selectAllSchedules() {
        const allScheduleIds = classSchedules.flatMap(
            (schedule) => schedule.schedule_ids || []
        );

        setSelectedScheduleIds(allScheduleIds);

        scrollToStudentEnrollmentArea();
    }

    function clearSchedules() {
        setSelectedScheduleIds([]);
    }

    async function runBulkAction(
        action,
        overrideScheduleIds = null,
        overrideStudentIds = null
    ) {
        const targetStudentIds = overrideStudentIds || selectedStudentIds;
        const targetScheduleIds = overrideScheduleIds || selectedScheduleIds;

        if (!activeGroupId) {
            setError("กรุณาเลือกกลุ่มเรียน");
            return;
        }

        if (targetStudentIds.length === 0) {
            setError("กรุณาเลือกนักเรียนอย่างน้อย 1 คน");
            return;
        }

        if (targetScheduleIds.length === 0) {
            setError("กรุณาเลือกรายวิชาอย่างน้อย 1 วิชา");
            return;
        }

        const endpointMap = {
            enroll: "/api/teacher/enrollments/bulk-enroll",
            drop: "/api/teacher/enrollments/bulk-drop",
            restore: "/api/teacher/enrollments/bulk-restore",
        };

        const methodMap = {
            enroll: "post",
            drop: "patch",
            restore: "patch",
        };

        setSaving(true);
        setError("");
        setMessage("");

        try {
            const response = await axios[methodMap[action]](
                endpointMap[action],
                {
                    student_group_id: activeGroupId,
                    student_ids: targetStudentIds,
                    class_schedule_ids: targetScheduleIds,
                }
            );

            // loadGroupData() เคลียร์ flash ระหว่างโหลด จึงค่อยตั้งข้อความหลัง refresh
            await loadGroupData(activeGroupId);
            setMessage(response.data.message || "ดำเนินการเรียบร้อยแล้ว");
        } catch (err) {
            setError(
                err.response?.data?.message || "ไม่สามารถดำเนินการได้"
            );
        } finally {
            setSaving(false);
        }
    }

    function enrollAllSubjects() {
        const allScheduleIds = classSchedules.flatMap(
            (schedule) => schedule.schedule_ids || []
        );

        setSelectedScheduleIds(allScheduleIds);

        runBulkAction("enroll", allScheduleIds);
    }

    if (loading) {
        return (
            <div className="space-y-5">
                <PageHeader
                    eyebrow="Enrollment Management"
                    title="จัดการลงทะเบียนเรียน"
                    description="ลงทะเบียนรายวิชาให้นักเรียนในกลุ่มที่ปรึกษา"
                    badge="กำลังโหลด..."
                />

                <PageCard title="กำลังโหลดข้อมูล">
                    <div className="py-10 text-center text-sm font-bold text-slate-500">
                        กำลังโหลดข้อมูล...
                    </div>
                </PageCard>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Enrollment Management"
                title="จัดการลงทะเบียนเรียน"
                description={
                    currentTerm
                        ? `จัดการลงทะเบียนรายวิชาในกลุ่มที่ปรึกษาหรือรายวิชาที่สอน ภาคเรียน ${currentTerm.term}/${currentTerm.academic_year?.name_th}`
                        : "จัดการลงทะเบียนรายวิชาในกลุ่มที่ปรึกษาหรือรายวิชาที่สอน"
                }
                badge={accessMode === "advisor"
                    ? `กลุ่มที่ดูแล ${groups.length} กลุ่ม`
                    : "รายวิชาที่ฉันสอน"}
            />

            {error && (
                <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 shadow-sm">
                    {error}
                </div>
            )}

            {message && (
                <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-700 shadow-sm">
                    {message}
                </div>
            )}

            <PageCard
                title="รูปแบบการลงทะเบียน"
                description="เลือกจัดการนักเรียนที่เป็นที่ปรึกษา หรือจัดการนักเรียนในรายวิชาที่ตนเองสอน"
            >
                <EnrollmentModeTabs
                    mode={accessMode}
                    onChange={setAccessMode}
                />
            </PageCard>

            {accessMode === "advisor" ? (
                <>
            <PageCard
                title="กลุ่มเรียนที่ปรึกษา"
                description="เลือกกลุ่มเรียนเพื่อจัดการลงทะเบียนรายวิชา"
            >
                <StudentGroupTabs
                    groups={groups}
                    selectedGroupId={activeGroupId}
                    onSelectGroup={setActiveGroupId}
                    loading={loading}
                />
            </PageCard>

            <PageCard
                title="ข้อมูลการลงทะเบียน"
                description={
                    activeGroup
                        ? activeGroup.name_th ||
                          activeGroup.short_name_th ||
                          activeGroup.group_code
                        : "เลือกกลุ่มเรียนเพื่อแสดงข้อมูล"
                }
            >
                {groupLoading ? (
                    <div className="py-10 text-center text-sm font-bold text-slate-500">
                        กำลังโหลดข้อมูลกลุ่มเรียน...
                    </div>
                ) : (
                    <>
                        <div className="mb-4 flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => changeViewMode("student")}
                                className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                                    viewMode === "student"
                                        ? "bg-blue-600 text-white"
                                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                }`}
                            >
                                จัดการตามนักเรียน
                            </button>

                            <button
                                type="button"
                                onClick={() => changeViewMode("subject")}
                                className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                                    viewMode === "subject"
                                        ? "bg-blue-600 text-white"
                                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                }`}
                            >
                                ตรวจตามรายวิชา
                            </button>
                        </div>

                        {viewMode === "student" ? (
                            <>
                                <div className="grid gap-4 lg:grid-cols-2">
                                    <EnrollmentStudentPanel
                                        students={students}
                                        selectedStudentIds={selectedStudentIds}
                                        onToggleStudent={toggleStudent}
                                        onSelectAll={selectAllStudents}
                                        onClear={clearStudents}
                                    />

                                    <EnrollmentSubjectPanel
                                        classSchedules={classSchedules}
                                        selectedScheduleIds={
                                            selectedScheduleIds
                                        }
                                        onToggleSchedule={toggleSchedule}
                                        onSelectAll={selectAllSchedules}
                                        onClear={clearSchedules}
                                    />
                                </div>

                                <EnrollmentActionBar
                                    saving={saving}
                                    onEnrollAllSubjects={enrollAllSubjects}
                                    onEnrollSelected={() =>
                                        runBulkAction("enroll")
                                    }
                                    onDropSelected={() =>
                                        runBulkAction("drop")
                                    }
                                    onRestoreSelected={() =>
                                        runBulkAction("restore")
                                    }
                                />
                            </>
                        ) : (
                            <EnrollmentSubjectReview
                                students={students}
                                classSchedules={classSchedules}
                                enrollments={enrollments}
                                activeSubjectId={activeSubjectId}
                                onSelectSubject={(subjectId) => {
                                    setActiveSubjectId(subjectId);
                                    scrollToSubjectReviewArea();
                                }}
                                saving={saving}
                                onEnrollStudents={(studentIds, scheduleIds) =>
                                    runBulkAction("enroll", scheduleIds, studentIds)
                                }
                                onDropStudents={(studentIds, scheduleIds) =>
                                    runBulkAction("drop", scheduleIds, studentIds)
                                }
                                onRestoreStudents={(studentIds, scheduleIds) =>
                                    runBulkAction("restore", scheduleIds, studentIds)
                                }
                            />
                        )}
                    </>
                )}
            </PageCard>
                </>
            ) : (
                <TeachingEnrollmentView />
            )}
        </div>
    );
}
