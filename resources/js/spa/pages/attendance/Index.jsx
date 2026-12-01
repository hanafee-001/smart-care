import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";

import PageHeader from "../../components/user/PageHeader";
import PageCard from "../../components/user/PageCard";

import AttendanceScheduleTabs from "./components/AttendanceScheduleTabs";
import AttendanceScheduleDetail from "./components/AttendanceScheduleDetail";
import AttendanceGroupTabs from "./components/AttendanceGroupTabs";
import AttendanceStudentCard from "./components/AttendanceStudentCard";
import AttendanceSummaryBar from "./components/AttendanceSummaryBar";
import AttendanceSubmitBar from "./components/AttendanceSubmitBar";
import AttendanceMessageModal from "./components/AttendanceMessageModal";
import AttendanceReportPanel from "./components/AttendanceReportPanel";

import { getDefaultActiveScheduleIndex } from "./helpers/attendanceSchedule";

import { formatSelectedDate, toDateInputValue } from "@/utils/thaiDate";
import {
    getDefaultSchoolDate,
    getWeekDays,
} from "@/utils/schoolWeek";

import {
    UsersRound as StudentsIcon,
    CheckCheck as CheckAllIcon,
    X as CloseIcon,
    CalendarDays as CalendarIcon,
} from "lucide-react";

function isValidDateParam(value) {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function getAttendanceTargetFromSearch(search) {
    const params = new URLSearchParams(search);

    const date = params.get("date");
    const classScheduleId = params.get("class_schedule_id");
    const studentGroupId = params.get("student_group_id");
    const periodStart = params.get("period_start");
    const periodEnd = params.get("period_end");

    return {
        date: isValidDateParam(date) ? date : null,
        classScheduleId: classScheduleId || null,
        studentGroupId: studentGroupId || null,
        periodStart: periodStart || null,
        periodEnd: periodEnd || null,
    };
}

function getAttendanceTargetKey(target) {
    return [
        target?.date || "",
        target?.classScheduleId || "",
        target?.studentGroupId || "",
        target?.periodStart || "",
        target?.periodEnd || "",
    ].join("|");
}

function isTargetForCurrentDate(target, date) {
    return Boolean(target?.date && target.date === date);
}

function findTargetScheduleIndex(schedules, target, date) {
    if (!isTargetForCurrentDate(target, date)) {
        return -1;
    }

    if (target.classScheduleId) {
        const foundById = schedules.findIndex(
            (schedule) => Number(schedule.id) === Number(target.classScheduleId)
        );

        if (foundById >= 0) {
            return foundById;
        }
    }

    if (target.periodStart && target.periodEnd) {
        const foundByPeriod = schedules.findIndex((schedule) => {
            return (
                Number(schedule.period_start) === Number(target.periodStart) &&
                Number(schedule.period_end) === Number(target.periodEnd)
            );
        });

        if (foundByPeriod >= 0) {
            return foundByPeriod;
        }
    }

    return -1;
}

function hasAttendanceTarget(target) {
    return Boolean(
        target?.date &&
            (target?.classScheduleId ||
                (target?.periodStart && target?.periodEnd))
    );
}

function findTargetGroup(schedule, target, date) {
    if (!schedule || !isTargetForCurrentDate(target, date)) {
        return null;
    }

    if (!target.studentGroupId) {
        return null;
    }

    const groups = schedule.student_groups || schedule.groups || [];

    return (
        groups.find(
            (group) => Number(group.id) === Number(target.studentGroupId)
        ) || null
    );
}

function emptyAttendanceTarget() {
    return {
        date: null,
        classScheduleId: null,
        studentGroupId: null,
        periodStart: null,
        periodEnd: null,
    };
}

function getEmptyScheduleMessage(meta) {
    if (meta?.message) {
        return meta.message;
    }

    switch (meta?.reasonCode) {
        case "outside_term":
        case "term_not_found":
            return "วันที่เลือกยังไม่อยู่ในช่วงเปิดภาคเรียน";

        case "holiday":
        case "class_cancel":
        case "not_school_day":
            return "วันนี้เป็นวันหยุดหรือไม่มีการเรียนการสอน";

        case "future_date":
            return "ไม่สามารถเช็คชื่อล่วงหน้าได้";

        default:
            return "วันนี้ยังไม่มีคาบสอน";
    }
}

function getCompactSchoolDayLabel(label) {
    if (label === "วันพฤหัสบดี") return "พฤหัส";
    if (label === "พฤหัสบดี") return "พฤหัส";

    return label;
}

export default function AttendanceIndex() {
    const location = useLocation();

    const initialAttendanceTarget = getAttendanceTargetFromSearch(
        location.search
    );

    const lastAppliedSearchRef = useRef(location.search);

    const [attendanceTarget, setAttendanceTarget] = useState(
        initialAttendanceTarget
    );

    const [date, setDate] = useState(
        () => initialAttendanceTarget.date || getDefaultSchoolDate()
    );

    const [schedules, setSchedules] = useState([]);
    const [scheduleAvailability, setScheduleAvailability] = useState({
        available: true,
        reasonCode: null,
        message: "",
    });
    const [activeIndex, setActiveIndex] = useState(0);
    const [selectedGroup, setSelectedGroup] = useState(null);

    const [students, setStudents] = useState([]);
    const [session, setSession] = useState(null);
    const [records, setRecords] = useState({});

    const [loadingSchedules, setLoadingSchedules] = useState(false);
    const [loadingStudents, setLoadingStudents] = useState(false);
    const [saving, setSaving] = useState(false);

    const [attendanceUnavailable, setAttendanceUnavailable] = useState({
        isUnavailable: false,
        title: "",
        message: "",
        reasonCode: null,
    });

    const [messageModal, setMessageModal] = useState({
        isOpen: false,
        title: "",
        message: "",
    });

    const [previewPhoto, setPreviewPhoto] = useState(null);
    const [activeMode, setActiveMode] = useState("check");

    const attendanceTargetKey = useMemo(
        () => getAttendanceTargetKey(attendanceTarget),
        [attendanceTarget]
    );

    const weekDays = useMemo(() => getWeekDays(date), [date]);

    const isSelectedDateToday = date === toDateInputValue(new Date());

    useEffect(() => {
        if (lastAppliedSearchRef.current === location.search) {
            return;
        }

        lastAppliedSearchRef.current = location.search;

        const nextTarget = getAttendanceTargetFromSearch(location.search);

        setAttendanceTarget(nextTarget);

        if (nextTarget.date) {
            setDate(nextTarget.date);
        }
    }, [location.search]);

    useEffect(() => {
        loadSchedules();
    }, [date, attendanceTargetKey]);

    const activeSchedule = useMemo(() => {
        return schedules[activeIndex] || null;
    }, [schedules, activeIndex]);

    const activeGroups = useMemo(() => {
        return activeSchedule?.student_groups || activeSchedule?.groups || [];
    }, [activeSchedule]);

    useEffect(() => {
        if (!activeSchedule) {
            resetAttendanceData();
            return;
        }

        const groups =
            activeSchedule?.student_groups || activeSchedule?.groups || [];

        const targetGroup = findTargetGroup(
            activeSchedule,
            attendanceTarget,
            date
        );

        const currentGroup = selectedGroup
            ? groups.find(
                  (group) => Number(group.id) === Number(selectedGroup.id)
              )
            : null;

        loadAttendanceByGroup(
            activeSchedule,
            targetGroup || currentGroup || groups[0]
        );
    }, [activeSchedule?.id, date, attendanceTargetKey]);

    const openMessageModal = (title, message) => {
        setMessageModal({
            isOpen: true,
            title,
            message,
        });
    };

    const closeMessageModal = () => {
        setMessageModal({
            isOpen: false,
            title: "",
            message: "",
        });
    };

    const resetAttendanceUnavailable = () => {
        setAttendanceUnavailable({
            isUnavailable: false,
            title: "",
            message: "",
            reasonCode: null,
        });
    };

    const getAttendanceWriteAvailability = (schedule, group) => {
        const groupAvailable = group?.attendance_write_available;
        const scheduleAvailable = schedule?.attendance_write_available;

        const available =
            groupAvailable !== undefined && groupAvailable !== null
                ? groupAvailable
                : scheduleAvailable !== undefined && scheduleAvailable !== null
                ? scheduleAvailable
                : true;

        const reasonCode =
            group?.attendance_write_reason_code ||
            schedule?.attendance_write_reason_code ||
            null;

        const message =
            group?.attendance_write_message ||
            schedule?.attendance_write_message ||
            "ไม่สามารถเช็คชื่อในช่วงเวลานี้ได้";

        return {
            available: available !== false,
            reasonCode,
            message,
        };
    };

    const resetAttendanceData = () => {
        setSelectedGroup(null);
        setStudents([]);
        setSession(null);
        setRecords({});
        resetAttendanceUnavailable();
    };

    const clearAttendanceTarget = () => {
        setAttendanceTarget(emptyAttendanceTarget());
    };

    const handleSelectDate = (nextDate) => {
        clearAttendanceTarget();
        setDate(nextDate);
    };

    const handleSelectSchedule = (index) => {
        clearAttendanceTarget();
        setActiveIndex(index);
    };

    const handleSelectGroup = (group) => {
        clearAttendanceTarget();
        loadAttendanceByGroup(activeSchedule, group);
    };

    const loadSchedules = async () => {
        setLoadingSchedules(true);

        try {
            const res = await axios.get("/api/teacher/attendance", {
                params: { date },
            });

            const loadedSchedules = res.data.schedules || [];

            setScheduleAvailability({
                available: res.data.attendance_available !== false,
                reasonCode: res.data.unavailable_reason_code || null,
                message: res.data.unavailable_message || "",
            });

            const shouldUseNotificationTarget =
                hasAttendanceTarget(attendanceTarget) &&
                isTargetForCurrentDate(attendanceTarget, date);

            const targetScheduleIndex = shouldUseNotificationTarget
                ? findTargetScheduleIndex(loadedSchedules, attendanceTarget, date)
                : -1;

            const defaultScheduleIndex = getDefaultActiveScheduleIndex(
                loadedSchedules,
                date
            );

            setSchedules(loadedSchedules);
            setActiveIndex(
                targetScheduleIndex >= 0 ? targetScheduleIndex : defaultScheduleIndex
            );
            resetAttendanceData();
        } catch (error) {
            console.error(error);

            if (error.response?.status === 403) {
                openMessageModal(
                    "ไม่มีสิทธิ์เข้าใช้งาน",
                    "คุณไม่มีสิทธิ์เข้าใช้งานระบบเช็คชื่อ"
                );
            } else {
                openMessageModal(
                    "เกิดข้อผิดพลาด",
                    "ไม่สามารถโหลดคาบสอนได้"
                );
            }
        } finally {
            setLoadingSchedules(false);
        }
    };

    const loadAttendanceByGroup = async (schedule, group) => {
        if (!schedule?.id || !group?.id) return;

        const writeAvailability = getAttendanceWriteAvailability(
            schedule,
            group
        );

        setSelectedGroup(group);

        if (!writeAvailability.available) {
            setStudents([]);
            setSession(null);
            setRecords({});
            setAttendanceUnavailable({
                isUnavailable: true,
                title: "ยังไม่สามารถเช็คชื่อได้",
                message: writeAvailability.message,
                reasonCode: writeAvailability.reasonCode,
            });
            setLoadingStudents(false);
            return;
        }

        resetAttendanceUnavailable();
        setLoadingStudents(true);

        try {
            const studentsRes = await axios.get(
                `/api/teacher/attendance/class-schedules/${schedule.id}/students`,
                {
                    params: {
                        date,
                        student_group_id: group.id,
                    },
                }
            );

            const sessionRes = await axios.post(
                "/api/teacher/attendance/sessions",
                {
                    class_schedule_id: schedule.id,
                    student_group_id: group.id,
                    session_date: date,
                }
            );

            const loadedStudents = studentsRes.data.students || [];
            const loadedSession = sessionRes.data.session;

            const initialRecords = {};

            loadedStudents.forEach((student) => {
                const oldRecord = loadedSession?.records?.find(
                    (record) =>
                        Number(record.student_id) === Number(student.student_id)
                );

                initialRecords[student.student_id] = {
                    student_id: student.student_id,
                    attendance_status: oldRecord?.attendance_status || null,
                    checkin_time: oldRecord?.checkin_time || null,
                    remark: oldRecord?.remark || "",
                };
            });

            setSelectedGroup(group);
            setStudents(loadedStudents);
            setSession(loadedSession);
            setRecords(initialRecords);
        } catch (error) {
            const status = error.response?.status;
            const message =
                error.response?.data?.message ||
                "ไม่สามารถโหลดรายชื่อนักเรียนได้";

            if (status === 422) {
                setSelectedGroup(group);
                setStudents([]);
                setSession(null);
                setRecords({});
                setAttendanceUnavailable({
                    isUnavailable: true,
                    title: "ยังไม่สามารถเช็คชื่อได้",
                    message,
                    reasonCode:
                        error.response?.data?.reason_code ||
                        error.response?.data?.code ||
                        null,
                });
                return;
            }

            console.error(error);

            openMessageModal("เกิดข้อผิดพลาด", message);
        } finally {
            setLoadingStudents(false);
        }
    };

    const updateActiveScheduleAttendanceStatus = (updatedSession) => {
        if (!updatedSession || !activeSchedule) return;

        const currentGroupId = selectedGroup?.id;
        let updatedSelectedGroup = null;

        setSchedules((prev) =>
            prev.map((schedule, index) => {
                if (index !== activeIndex) return schedule;

                const originalGroups =
                    schedule.student_groups || schedule.groups || [];

                const nextGroups = originalGroups.map((group) => {
                    const isTargetGroup =
                        Number(group.id) ===
                        Number(updatedSession.student_group_id);

                    const nextGroup = isTargetGroup
                        ? {
                              ...group,
                              attendance_status: updatedSession.status,
                              attendance_can_edit: updatedSession.can_edit,
                              attendance_session_id: updatedSession.id,
                              attendance_submitted_at:
                                  updatedSession.submitted_at,
                              attendance_locked_at: updatedSession.locked_at,
                          }
                        : group;

                    if (Number(nextGroup.id) === Number(currentGroupId)) {
                        updatedSelectedGroup = nextGroup;
                    }

                    return nextGroup;
                });

                const hasSubmittedGroup = nextGroups.some(
                    (group) => group.attendance_status === "submitted"
                );

                const hasDraftGroup = nextGroups.some(
                    (group) => group.attendance_status === "draft"
                );

                const allGroupsLocked =
                    nextGroups.length > 0 &&
                    nextGroups.every(
                        (group) => group.attendance_status === "locked"
                    );

                let scheduleStatus = null;

                if (allGroupsLocked) {
                    scheduleStatus = "locked";
                } else if (hasSubmittedGroup) {
                    scheduleStatus = "submitted";
                } else if (hasDraftGroup) {
                    scheduleStatus = "draft";
                }

                return {
                    ...schedule,
                    attendance_status: scheduleStatus,
                    attendance_can_edit: updatedSession.can_edit,
                    attendance_session_id: updatedSession.id,
                    attendance_submitted_at: updatedSession.submitted_at,
                    attendance_locked_at: updatedSession.locked_at,
                    student_groups: nextGroups,
                    groups: nextGroups,
                };
            })
        );

        if (updatedSelectedGroup) {
            setSelectedGroup(updatedSelectedGroup);
        }
    };

    const updateStudentStatus = (studentId, status) => {
        setRecords((prev) => ({
            ...prev,
            [studentId]: {
                ...prev[studentId],
                student_id: studentId,
                attendance_status: status,
            },
        }));
    };

    const markAllPresent = () => {
        const nextRecords = {};

        students.forEach((student) => {
            nextRecords[student.student_id] = {
                ...records[student.student_id],
                student_id: student.student_id,
                attendance_status: "present",
            };
        });

        setRecords(nextRecords);
    };

    const getUncheckedStudents = () => {
        return students.filter((student) => {
            return !records[student.student_id]?.attendance_status;
        });
    };

    const validateCheckedAll = () => {
        const uncheckedStudents = getUncheckedStudents();

        if (uncheckedStudents.length > 0) {
            openMessageModal(
                "ยังเช็คชื่อไม่ครบ",
                `ยังเช็คชื่อไม่ครบ ${uncheckedStudents.length} คน กรุณาเช็คให้ครบก่อนส่งผลเช็คชื่อ`
            );

            return false;
        }

        return true;
    };

    const saveRecords = async () => {
        if (!session) {
            if (attendanceUnavailable.isUnavailable) {
                openMessageModal(
                    attendanceUnavailable.title || "ยังไม่สามารถเช็คชื่อได้",
                    attendanceUnavailable.message ||
                        "ไม่สามารถเช็คชื่อในช่วงเวลานี้ได้"
                );
            }

            return;
        }

        setSaving(true);

        try {
            const res = await axios.put(
                `/api/teacher/attendance/sessions/${session.id}/records`,
                {
                    records: Object.values(records),
                }
            );

            setSession(res.data.session);
            updateActiveScheduleAttendanceStatus(res.data.session);

            openMessageModal("สำเร็จ", "บันทึกร่างเรียบร้อย");
        } catch (error) {
            console.error(error);

            openMessageModal(
                "บันทึกไม่สำเร็จ",
                error.response?.data?.message ||
                    "ไม่สามารถบันทึกผลเช็คชื่อได้"
            );
        } finally {
            setSaving(false);
        }
    };

    const submitAttendance = async () => {
        if (!session) {
            if (attendanceUnavailable.isUnavailable) {
                openMessageModal(
                    attendanceUnavailable.title || "ยังไม่สามารถเช็คชื่อได้",
                    attendanceUnavailable.message ||
                        "ไม่สามารถเช็คชื่อในช่วงเวลานี้ได้"
                );
            }

            return;
        }

        if (!validateCheckedAll()) return;

        setSaving(true);

        try {
            await axios.put(
                `/api/teacher/attendance/sessions/${session.id}/records`,
                {
                    records: Object.values(records),
                }
            );

            const res = await axios.post(
                `/api/teacher/attendance/sessions/${session.id}/submit`
            );

            setSession(res.data.session);
            updateActiveScheduleAttendanceStatus(res.data.session);

            openMessageModal("สำเร็จ", "ส่งผลเช็คชื่อเรียบร้อย");
        } catch (error) {
            console.error(error);

            openMessageModal(
                "ส่งผลไม่สำเร็จ",
                error.response?.data?.message ||
                    "ไม่สามารถส่งผลเช็คชื่อได้"
            );
        } finally {
            setSaving(false);
        }
    };

    const summary = useMemo(() => {
        const result = {
            present: 0,
            late: 0,
            personal_leave: 0,
            sick_leave: 0,
            absent: 0,
        };

        Object.values(records).forEach((record) => {
            if (!record.attendance_status) return;

            result[record.attendance_status] =
                (result[record.attendance_status] || 0) + 1;
        });

        return result;
    }, [records]);

    const uncheckedCount = getUncheckedStudents().length;

    const canEdit = session?.can_edit ?? true;
    const isSubmitted = session?.status === "submitted";
    const isLocked = attendanceUnavailable.isUnavailable || !canEdit;

    return (
        <div className="space-y-5">
            <PageHeader
                title="เช็คชื่อการเข้าเรียน"
                eyebrow="Attendance"
                description="เลือกวัน คาบสอน และกลุ่มเรียน เพื่อบันทึกการมาเรียน"
                badge={
                    selectedGroup
                        ? selectedGroup.short_name_th ||
                          selectedGroup.name_th ||
                          "กลุ่มเรียน"
                        : `คาบสอน ${schedules.length} รายการ`
                }
            />

            <div className="rounded-[1.75rem] border border-white/60 bg-white/65 p-2 shadow-sm shadow-violet-900/5 backdrop-blur-xl">
                <div className="grid grid-cols-[0.85fr_1.15fr] gap-2 sm:grid-cols-2">
                    <button
                        type="button"
                        onClick={() => setActiveMode("check")}
                        className={`
                            inline-flex min-w-0 items-center justify-center gap-1.5 rounded-2xl px-3 py-3
                            text-[13px] font-bold leading-none whitespace-nowrap transition
                            sm:gap-2 sm:text-sm
                            ${
                                activeMode === "check"
                                    ? "bg-violet-600 text-white shadow-lg shadow-violet-900/15"
                                    : "bg-white/80 text-slate-600 hover:bg-white hover:text-violet-700"
                            }
                        `}
                    >
                        <CheckAllIcon size={18} />
                        เช็คชื่อ
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveMode("report")}
                        className={`
                            inline-flex min-w-0 items-center justify-center gap-1.5 rounded-2xl px-3 py-3
                            text-[13px] font-bold leading-none whitespace-nowrap transition
                            sm:gap-2 sm:text-sm
                            ${
                                activeMode === "report"
                                    ? "bg-violet-600 text-white shadow-lg shadow-violet-900/15"
                                    : "bg-white/80 text-slate-600 hover:bg-white hover:text-violet-700"
                            }
                        `}
                    >
                        <CalendarIcon size={18} />
                        รายงานการเข้าเรียน
                    </button>
                </div>
            </div>

            {activeMode === "check" && (
                <>
                    <PageCard
                        title="คาบสอนประจำสัปดาห์"
                        description={`วันที่เลือก: ${formatSelectedDate(date)}`}
                        actions={
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-violet-100 bg-white/90 px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-violet-50">
                                <CalendarIcon size={18} className="text-violet-600" />
                                <span className="hidden sm:inline">เลือกวันที่</span>

                                <input
                                    type="date"
                                    value={date}
                                    onChange={(e) => handleSelectDate(e.target.value)}
                                    className="w-[8.5rem] bg-transparent text-sm font-bold text-slate-700 outline-none"
                                />
                            </label>
                        }
                    >
                        <div className="mb-4 grid grid-cols-5 gap-2">
                            {weekDays.map((day) => {
                                const active = day.date === date;

                                return (
                                    <button
                                        key={day.date}
                                        type="button"
                                        onClick={() => handleSelectDate(day.date)}
                                        className={`
                                            min-w-0 overflow-hidden rounded-2xl border px-1.5 py-3 text-center transition sm:px-2
                                            ${
                                                active
                                                    ? "border-violet-500 bg-violet-600 text-white shadow-lg shadow-violet-900/20"
                                                    : "border-violet-100 bg-white text-slate-600 hover:bg-violet-50"
                                            }
                                        `}
                                    >
                                        <div className="min-w-0">
                                            <span className="block truncate text-[13px] font-black leading-tight sm:hidden">
                                                {getCompactSchoolDayLabel(day.label)}
                                            </span>

                                            <span className="hidden truncate text-sm font-black leading-tight sm:block">
                                                {day.label}
                                            </span>
                                        </div>

                                        <div
                                            className={`mt-1 truncate text-xs font-bold ${
                                                active ? "text-white/80" : "text-slate-400"
                                            }`}
                                        >
                                            {day.shortDate}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {loadingSchedules && (
                            <div className="rounded-2xl border border-violet-100 bg-violet-50/60 px-4 py-6 text-center text-sm font-bold text-slate-500">
                                กำลังโหลดคาบสอน...
                            </div>
                        )}

                        {!loadingSchedules && schedules.length === 0 && (
                            <div className="rounded-2xl border border-dashed border-violet-100 bg-violet-50/60 px-4 py-6 text-center text-sm font-bold text-slate-500">
                                {getEmptyScheduleMessage(scheduleAvailability)}
                            </div>
                        )}

                        {!loadingSchedules && schedules.length > 0 && (
                            <div className="rounded-[1.75rem] border-2 border-violet-200 bg-violet-50/60 p-1 shadow-inner">
                                {/* <div className="overflow-hidden rounded-[1.75rem] border border-violet-100 bg-white shadow-lg shadow-violet-950/5"> */}
                                <AttendanceScheduleTabs
                                    schedules={schedules}
                                    activeIndex={activeIndex}
                                    onChange={handleSelectSchedule}
                                />

                                <AttendanceScheduleDetail
                                    schedule={activeSchedule}
                                    selectedGroup={selectedGroup}
                                    onSelectGroup={handleSelectGroup}
                                    isSelectedDateToday={isSelectedDateToday}
                                />
                            </div>
                        )}
                    </PageCard>

                    {activeSchedule && (
                        <>
                            <AttendanceSummaryBar
                                summary={summary}
                                total={students.length}
                                unchecked={uncheckedCount}
                            />

                            <section className="space-y-4 pb-28">
                                <AttendanceGroupTabs
                                    groups={activeGroups}
                                    selectedGroup={selectedGroup}
                                    onChange={handleSelectGroup}
                                />

                                <div className="rounded-[1.75rem] border border-violet-100 bg-white/85 px-4 py-4 shadow-xl shadow-violet-950/5 backdrop-blur">
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 text-sm font-semibold text-violet-700">
                                                <StudentsIcon size={16} />
                                                รายชื่อนักเรียน
                                            </div>

                                            <div className="truncate text-lg font-black text-slate-900">
                                                {selectedGroup?.short_name_th ||
                                                    selectedGroup?.name_th ||
                                                    "ไม่ระบุกลุ่มเรียน"}
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={markAllPresent}
                                            disabled={isLocked || loadingStudents}
                                            className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                                        >
                                            <CheckAllIcon size={18} />
                                            มาเรียนทั้งหมด
                                        </button>
                                    </div>

                                    {uncheckedCount > 0 && (
                                        <p className="mt-2 text-xs font-bold text-amber-600">
                                            ยังไม่ได้เช็คชื่อ {uncheckedCount} คน
                                        </p>
                                    )}
                                </div>

                                {!loadingStudents &&
                                    attendanceUnavailable.isUnavailable && (
                                        <PageCard>
                                            <div className="rounded-2xl border border-violet-100 bg-violet-50/60 px-4 py-5 text-center">
                                                <div className="text-sm font-bold text-violet-700">
                                                    {attendanceUnavailable.title ||
                                                        "ยังไม่สามารถเช็คชื่อได้"}
                                                </div>

                                                <div className="mt-1 text-sm font-medium text-slate-500">
                                                    {attendanceUnavailable.message ||
                                                        "ไม่สามารถเช็คชื่อในช่วงเวลานี้ได้"}
                                                </div>
                                            </div>
                                        </PageCard>
                                    )}

                                {!attendanceUnavailable.isUnavailable &&
                                    loadingStudents && (
                                        <PageCard>
                                            <div className="text-sm font-medium text-slate-500">
                                                กำลังโหลดรายชื่อนักเรียน...
                                            </div>
                                        </PageCard>
                                    )}

                                {!attendanceUnavailable.isUnavailable &&
                                    !loadingStudents &&
                                    students.length === 0 && (
                                        <PageCard>
                                            <div className="text-sm font-medium text-slate-500">
                                                ไม่พบรายชื่อนักเรียนในคาบนี้
                                            </div>
                                        </PageCard>
                                    )}

                                {!attendanceUnavailable.isUnavailable &&
                                    !loadingStudents &&
                                    students.map((student) => (
                                        <AttendanceStudentCard
                                            key={student.student_id}
                                            student={student}
                                            record={records[student.student_id]}
                                            disabled={isLocked}
                                            onChangeStatus={updateStudentStatus}
                                            onPreviewPhoto={setPreviewPhoto}
                                        />
                                    ))}
                            </section>

                            <AttendanceSubmitBar
                                saving={saving}
                                isSubmitted={isSubmitted}
                                isLocked={isLocked}
                                onSave={saveRecords}
                                onSubmit={submitAttendance}
                            />
                        </>
                    )}
                </>
            )}

            {activeMode === "report" && <AttendanceReportPanel />}

            <AttendanceMessageModal
                isOpen={messageModal.isOpen}
                title={messageModal.title}
                message={messageModal.message}
                onClose={closeMessageModal}
            />

            {previewPhoto && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 px-4">
                    <div className="relative max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl">
                        <button
                            type="button"
                            onClick={() => setPreviewPhoto(null)}
                            className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 text-slate-700 shadow transition hover:bg-white"
                        >
                            <CloseIcon size={22} />
                        </button>

                        <img
                            src={previewPhoto}
                            alt="student preview"
                            className="max-h-[90vh] w-full object-contain"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
