import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import PageHeader from "../../components/user/PageHeader";
import PageCard from "../../components/user/PageCard";

import MorningAssemblyGroupTabs from "./components/MorningAssemblyGroupTabs";
import MorningAssemblyStudentCard from "./components/MorningAssemblyStudentCard";
import MorningAssemblySummaryBar from "./components/MorningAssemblySummaryBar";
import MorningAssemblySubmitBar from "./components/MorningAssemblySubmitBar";
import MorningAssemblyMessageModal from "./components/MorningAssemblyMessageModal";
import MorningAssemblyExemptionModal from "./components/MorningAssemblyExemptionModal";
import MorningAssemblyGroupSettingModal from "./components/MorningAssemblyGroupSettingModal";
import MorningAssemblyReportPanel from "./components/MorningAssemblyReportPanel";

import {
    getDefaultAssemblyDate,
    getWeekDays,
    formatSelectedDate,
} from "./helpers/morningAssemblyDate";

import {
    UsersRound as StudentsIcon,
    CheckCheck as CheckAllIcon,
    CalendarDays as CalendarIcon,
    X as CloseIcon,
    Megaphone as AssemblyIcon,
    Settings as SettingsIcon,
    ListChecks as CheckTabIcon,
    BarChart3 as ReportTabIcon,
} from "lucide-react";

function normalizeStudentRecord(student) {
    return {
        student_id: student.id,
        status: student.record?.status || (student.is_exempted ? "exempted" : null),
        remark: student.record?.remark || "",
    };
}


function normalizeAssemblyAvailability(payload = {}) {
    const calendarAvailable =
        payload.calendar?.morning_assembly_available ??
        payload.calendar?.is_school_day ??
        true;

    const assemblyAvailable =
        payload.assembly_available ??
        calendarAvailable;

    return {
        assembly_available: Boolean(assemblyAvailable),
        unavailable_reason_code: payload.unavailable_reason_code || null,
        unavailable_message: payload.unavailable_message || null,
        assembly_write_available: Boolean(
            payload.assembly_write_available ?? assemblyAvailable
        ),
        assembly_write_reason_code:
            payload.assembly_write_reason_code ||
            payload.unavailable_reason_code ||
            null,
        assembly_write_message:
            payload.assembly_write_message ||
            payload.unavailable_message ||
            null,
        is_in_term: payload.is_in_term ?? true,
        is_future_date: payload.is_future_date ?? false,
    };
}

function getAssemblyUnavailableMessage(availability, fallback = "วันนี้ไม่เปิดให้เช็คชื่อหน้าเสาธง") {
    if (availability?.assembly_write_message) {
        return availability.assembly_write_message;
    }

    if (availability?.unavailable_message) {
        return availability.unavailable_message;
    }

    switch (availability?.assembly_write_reason_code || availability?.unavailable_reason_code) {
        case "outside_term":
        case "term_not_found":
            return "วันที่เลือกยังไม่อยู่ในช่วงเปิดภาคเรียน";

        case "future_date":
            return "ไม่สามารถเช็คชื่อหน้าเสาธงล่วงหน้าได้";

        case "holiday":
        case "class_cancel":
        case "not_school_day":
            return "วันนี้เป็นวันหยุดหรือไม่มีการเข้าแถวหน้าเสาธง";

        case "group_exempted":
            return "กลุ่มนี้ไม่ต้องเข้าแถวหน้าเสาธงในภาคเรียนนี้";

        default:
            return fallback;
    }
}

function getGroupWriteAvailability(group, availability) {
    return Boolean(
        group?.assembly_write_available ??
            availability?.assembly_write_available ??
            availability?.assembly_available ??
            true
    );
}

function getGroupWriteMessage(group, availability) {
    return (
        group?.assembly_write_message ||
        getAssemblyUnavailableMessage(availability, "ไม่สามารถเช็คชื่อหน้าเสาธงในวันนี้ได้")
    );
}

function getCompactSchoolDayLabel(label) {
    if (label === "วันพฤหัสบดี") return "พฤหัส";
    if (label === "พฤหัสบดี") return "พฤหัส";

    return label;
}

export default function MorningAssemblyIndex() {
    const [date, setDate] = useState(() => getDefaultAssemblyDate());
    const [term, setTerm] = useState(null);
    const [calendar, setCalendar] = useState(null);
    const [availability, setAvailability] = useState(() =>
        normalizeAssemblyAvailability()
    );
    const [groups, setGroups] = useState([]);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [setting, setSetting] = useState(null);

    const [students, setStudents] = useState([]);
    const [session, setSession] = useState(null);
    const [records, setRecords] = useState({});

    const [loadingGroups, setLoadingGroups] = useState(false);
    const [loadingStudents, setLoadingStudents] = useState(false);
    const [saving, setSaving] = useState(false);

    const [messageModal, setMessageModal] = useState({
        isOpen: false,
        title: "",
        message: "",
    });

    const [previewPhoto, setPreviewPhoto] = useState(null);
    const [exemptionTarget, setExemptionTarget] = useState(null);
    const [groupSettingOpen, setGroupSettingOpen] = useState(false);
    const [activeTab, setActiveTab] = useState("check");

    const weekDays = useMemo(() => getWeekDays(date), [date]);

    useEffect(() => {
        loadOverview();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [date]);

    useEffect(() => {
        if (!selectedGroup?.id) {
            resetStudentData();
            return;
        }

        loadStudents(selectedGroup);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedGroup?.id, date]);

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

    const resetStudentData = () => {
        setSetting(null);
        setStudents([]);
        setSession(null);
        setRecords({});
    };

    const loadOverview = async () => {
        setLoadingGroups(true);

        try {
            const res = await axios.get(route("teacher.morning-assembly.index"), {
                params: { date },
            });

            const loadedGroups = res.data.groups || [];

            setTerm(res.data.term || null);
            setCalendar(res.data.calendar || null);
            setAvailability(normalizeAssemblyAvailability(res.data));
            setGroups(loadedGroups);

            setSelectedGroup((current) => {
                if (!loadedGroups.length) return null;

                const stillExists = current
                    ? loadedGroups.find(
                          (group) => Number(group.id) === Number(current.id)
                      )
                    : null;

                return stillExists || loadedGroups[0];
            });
        } catch (error) {
            console.error(error);

            openMessageModal(
                "เกิดข้อผิดพลาด",
                error.response?.data?.message ||
                    "ไม่สามารถโหลดข้อมูลเช็คชื่อหน้าเสาธงได้"
            );
        } finally {
            setLoadingGroups(false);
        }
    };

    const loadStudents = async (group) => {
        if (!group?.id) return;

        setLoadingStudents(true);

        try {
            const res = await axios.get(
                route("teacher.morning-assembly.groups.students", {
                    group: group.id,
                }),
                {
                    params: { date },
                }
            );

            const loadedStudents = res.data.students || [];
            const initialRecords = {};

            loadedStudents.forEach((student) => {
                initialRecords[student.id] = normalizeStudentRecord(student);
            });

            setTerm(res.data.term || null);
            setCalendar(res.data.calendar || null);
            setAvailability(normalizeAssemblyAvailability(res.data));
            setSetting(res.data.setting || null);
            setSession(res.data.session || null);
            setStudents(loadedStudents);
            setRecords(initialRecords);

            if (res.data.group) {
                setSelectedGroup(res.data.group);
            }
        } catch (error) {
            console.error(error);

            openMessageModal(
                "เกิดข้อผิดพลาด",
                error.response?.data?.message ||
                    "ไม่สามารถโหลดรายชื่อนักเรียนได้"
            );
        } finally {
            setLoadingStudents(false);
        }
    };

    const handleSelectDate = (nextDate) => {
        setDate(nextDate);
    };

    const handleSelectGroup = (group) => {
        setSelectedGroup(group);
    };

    const getOrCreateSession = async () => {
        if (session?.id) return session;

        if (!selectedGroup?.id) {
            throw new Error("ไม่พบกลุ่มเรียนที่เลือก");
        }

        const writeAvailable = getGroupWriteAvailability(
            selectedGroup,
            availability
        );

        if (!writeAvailable) {
            throw new Error(getGroupWriteMessage(selectedGroup, availability));
        }

        const res = await axios.post(route("teacher.morning-assembly.sessions.store"), {
            student_group_id: selectedGroup.id,
            date,
        });

        setSession(res.data.session);

        return res.data.session;
    };

    const updateStudentStatus = (studentId, status) => {
        const student = students.find((item) => Number(item.id) === Number(studentId));

        if (student?.is_exempted) return;

        setRecords((prev) => ({
            ...prev,
            [studentId]: {
                ...prev[studentId],
                student_id: studentId,
                status,
            },
        }));
    };

    const markAllPresent = () => {
        const nextRecords = { ...records };

        students.forEach((student) => {
            if (student.is_exempted) {
                nextRecords[student.id] = {
                    ...nextRecords[student.id],
                    student_id: student.id,
                    status: "exempted",
                };
                return;
            }

            nextRecords[student.id] = {
                ...nextRecords[student.id],
                student_id: student.id,
                status: "present",
            };
        });

        setRecords(nextRecords);
    };

    const getUncheckedStudents = () => {
        return students.filter((student) => {
            if (student.is_exempted) return false;

            return !records[student.id]?.status;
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
        setSaving(true);

        try {
            const activeSession = await getOrCreateSession();

            const res = await axios.put(
                route("teacher.morning-assembly.sessions.records.update", {
                    session: activeSession.id,
                }),
                {
                    records: Object.values(records),
                }
            );

            setSession(res.data.session);
            await loadStudents(selectedGroup);

            openMessageModal("สำเร็จ", "บันทึกร่างเรียบร้อย");
        } catch (error) {
            console.error(error);

            openMessageModal(
                "บันทึกไม่สำเร็จ",
                error.response?.data?.message ||
                    error.message ||
                    "ไม่สามารถบันทึกผลเช็คชื่อหน้าเสาธงได้"
            );
        } finally {
            setSaving(false);
        }
    };

    const submitAssembly = async () => {
        if (!validateCheckedAll()) return;

        setSaving(true);

        try {
            const activeSession = await getOrCreateSession();

            await axios.put(
                route("teacher.morning-assembly.sessions.records.update", {
                    session: activeSession.id,
                }),
                {
                    records: Object.values(records),
                }
            );

            const res = await axios.post(
                route("teacher.morning-assembly.sessions.submit", {
                    session: activeSession.id,
                })
            );

            setSession(res.data.session);
            await loadStudents(selectedGroup);

            openMessageModal("สำเร็จ", "ส่งผลเช็คชื่อหน้าเสาธงเรียบร้อย");
        } catch (error) {
            console.error(error);

            openMessageModal(
                "ส่งผลไม่สำเร็จ",
                error.response?.data?.message ||
                    "ไม่สามารถส่งผลเช็คชื่อหน้าเสาธงได้"
            );
        } finally {
            setSaving(false);
        }
    };

    const saveGroupSetting = async (formData) => {
        if (!selectedGroup?.id) return;

        setSaving(true);

        try {
            await axios.put(
                route("teacher.morning-assembly.groups.setting.update", {
                    group: selectedGroup.id,
                }),
                {
                    is_required: formData.is_required,
                    exempt_type: formData.is_required
                        ? null
                        : formData.exempt_type || null,
                    note: formData.is_required ? null : formData.note || null,
                }
            );

            setGroupSettingOpen(false);
            await loadOverview();
            await loadStudents(selectedGroup);

            openMessageModal("สำเร็จ", "บันทึกตั้งค่ากลุ่มเข้าแถวเรียบร้อย");
        } catch (error) {
            console.error(error);

            openMessageModal(
                "บันทึกไม่สำเร็จ",
                error.response?.data?.message ||
                    "ไม่สามารถบันทึกตั้งค่ากลุ่มเข้าแถวได้"
            );
        } finally {
            setSaving(false);
        }
    };

    const saveExemption = async (formData) => {
        if (!exemptionTarget?.student) return;

        setSaving(true);

        try {
            const payload = {
                student_group_id: selectedGroup.id,
                student_id: exemptionTarget.student.id,
                exempt_type: formData.exempt_type,
                reason: formData.reason || null,
                start_date: formData.start_date || null,
                end_date: formData.end_date || null,
                is_active: true,
            };

            if (exemptionTarget.student.exemption?.id) {
                await axios.put(
                    route("teacher.morning-assembly.exemptions.update", {
                        exemption: exemptionTarget.student.exemption.id,
                    }),
                    payload
                );
            } else {
                await axios.post(
                    route("teacher.morning-assembly.exemptions.store"),
                    payload
                );
            }

            setExemptionTarget(null);
            await loadStudents(selectedGroup);

            openMessageModal("สำเร็จ", "บันทึกข้อมูลยกเว้นเรียบร้อย");
        } catch (error) {
            console.error(error);

            openMessageModal(
                "บันทึกไม่สำเร็จ",
                error.response?.data?.message ||
                    "ไม่สามารถบันทึกข้อมูลยกเว้นได้"
            );
        } finally {
            setSaving(false);
        }
    };

    const deleteExemption = async () => {
        if (!exemptionTarget?.student?.exemption?.id) return;

        setSaving(true);

        try {
            await axios.delete(
                route("teacher.morning-assembly.exemptions.destroy", {
                    exemption: exemptionTarget.student.exemption.id,
                })
            );

            setExemptionTarget(null);
            await loadStudents(selectedGroup);

            openMessageModal("สำเร็จ", "ยกเลิกข้อมูลยกเว้นเรียบร้อย");
        } catch (error) {
            console.error(error);

            openMessageModal(
                "ยกเลิกไม่สำเร็จ",
                error.response?.data?.message ||
                    "ไม่สามารถยกเลิกข้อมูลยกเว้นได้"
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
            exempted: 0,
        };

        Object.values(records).forEach((record) => {
            if (!record.status) return;

            result[record.status] = (result[record.status] || 0) + 1;
        });

        return result;
    }, [records]);

    const uncheckedCount = getUncheckedStudents().length;

    const assemblyAvailable =
        availability?.assembly_available ??
        calendar?.morning_assembly_available ??
        true;
    const assemblyWriteAvailable = getGroupWriteAvailability(
        selectedGroup,
        availability
    );
    const assemblyWriteMessage = getGroupWriteMessage(
        selectedGroup,
        availability
    );
    const groupRequired =
        setting?.is_required ??
        selectedGroup?.morning_assembly_setting?.is_required ??
        true;
    const canUsePage = assemblyAvailable && assemblyWriteAvailable && groupRequired;

    const isSubmitted = session?.status === "submitted";
    const isLocked = session?.status === "locked";
    const isCancelled = session?.status === "cancelled";
    const isReadOnly = isLocked || isCancelled || !canUsePage;

    const selectedGroupLabel =
        selectedGroup?.short_name_th ||
        selectedGroup?.name_th ||
        "กลุ่มเรียน";

    return (
        <div className="space-y-5">
            <PageHeader
                title="เช็คชื่อหน้าเสาธง"
                eyebrow="Morning Assembly"
                description="เลือกวันและกลุ่มเรียนที่ปรึกษา เพื่อบันทึกการเข้าแถวหน้าเสาธง"
                badge={selectedGroup ? selectedGroupLabel : `กลุ่มที่ปรึกษา ${groups.length} กลุ่ม`}
            />

            <div className="rounded-[1.75rem] border border-violet-100 bg-white/80 p-2 shadow-xl shadow-violet-950/5 backdrop-blur">
                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveTab("check")}
                        className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-black transition ${
                            activeTab === "check"
                                ? "bg-violet-600 text-white shadow-lg shadow-violet-900/20"
                                : "bg-slate-50 text-slate-600 hover:bg-violet-50 hover:text-violet-700"
                        }`}
                    >
                        <CheckTabIcon size={18} />
                        เช็คชื่อ
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab("report")}
                        className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-black transition ${
                            activeTab === "report"
                                ? "bg-blue-600 text-white shadow-lg shadow-blue-900/20"
                                : "bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                        }`}
                    >
                        <ReportTabIcon size={18} />
                        สรุปผล
                    </button>
                </div>
            </div>

            {activeTab === "check" && (
            <PageCard
                title="วันที่เช็คชื่อ"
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
                                    rounded-2xl border px-2 py-3 text-center transition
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
                                    className={`mt-1 text-xs font-bold ${
                                        active
                                            ? "text-white/80"
                                            : "text-slate-400"
                                    }`}
                                >
                                    {day.shortDate}
                                </div>
                            </button>
                        );
                    })}
                </div>

                {!assemblyAvailable && (
                    <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-4 text-sm text-amber-800">
                        <div className="font-black">วันนี้งดเช็คชื่อหน้าเสาธง</div>
                        <div className="mt-1 font-medium">
                            {getAssemblyUnavailableMessage(availability)}
                        </div>
                    </div>
                )}

                {assemblyAvailable && !assemblyWriteAvailable && (
                    <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-4 text-sm text-blue-800">
                        <div className="font-black">ยังไม่สามารถเช็คชื่อหน้าเสาธงได้</div>
                        <div className="mt-1 font-medium">
                            {assemblyWriteMessage}
                        </div>
                    </div>
                )}

                {loadingGroups && (
                    <div className="rounded-2xl border border-violet-100 bg-violet-50/60 px-4 py-6 text-center text-sm font-bold text-slate-500">
                        กำลังโหลดกลุ่มที่ปรึกษา...
                    </div>
                )}

                {!loadingGroups && groups.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-violet-100 bg-violet-50/60 px-4 py-6 text-center text-sm font-bold text-slate-500">
                        ไม่พบกลุ่มเรียนที่เป็นครูที่ปรึกษา
                    </div>
                )}
            </PageCard>
            )}

            {groups.length > 0 && activeTab === "check" && (
                <>
                    <MorningAssemblySummaryBar
                        summary={summary}
                        total={students.length}
                        unchecked={uncheckedCount}
                    />

                    <section className="space-y-4 pb-28">
                        <MorningAssemblyGroupTabs
                            groups={groups}
                            selectedGroup={selectedGroup}
                            onChange={handleSelectGroup}
                        />

                        <div className="rounded-[1.75rem] border border-violet-100 bg-white/85 px-4 py-4 shadow-xl shadow-violet-950/5 backdrop-blur">
                            <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 text-sm font-semibold text-violet-700">
                                        <AssemblyIcon size={16} />
                                        รายชื่อนักเรียนหน้าเสาธง
                                    </div>

                                    <div className="truncate text-lg font-black text-slate-900">
                                        {selectedGroupLabel}
                                    </div>

                                    {term?.label && (
                                        <div className="mt-1 text-xs font-bold text-slate-500">
                                            {term.label}
                                            {session?.week_no
                                                ? ` · สัปดาห์ที่ ${session.week_no}`
                                                : ""}
                                            {session?.status_label
                                                ? ` · ${session.status_label}`
                                                : ""}
                                        </div>
                                    )}
                                </div>

                                <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                                    <button
                                        type="button"
                                        onClick={() => setGroupSettingOpen(true)}
                                        disabled={loadingStudents}
                                        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-2.5 py-2 text-sm font-bold text-blue-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none"
                                    >
                                        <SettingsIcon size={18} />
                                        ตั้งค่ากลุ่ม
                                    </button>

                                    <button
                                        type="button"
                                        onClick={markAllPresent}
                                        disabled={isReadOnly || loadingStudents}
                                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-2.5 py-2 text-sm font-bold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                                    >
                                        <CheckAllIcon size={18} />
                                        มาทั้งหมด
                                    </button>
                                </div>
                            </div>

                            {!groupRequired && (
                                <div className="mt-3 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                                    <div className="font-black">
                                        กลุ่มนี้ไม่ต้องเข้าแถวหน้าเสาธงในภาคเรียนนี้
                                    </div>

                                    <div className="mt-1 font-bold">
                                        ประเภท: {setting?.exempt_type_label || "ไม่ระบุประเภท"}
                                    </div>

                                    {setting?.note && (
                                        <div className="mt-1 text-xs font-medium text-amber-700">
                                            บันทึกเพิ่มเติม: {setting.note}
                                        </div>
                                    )}

                                    <div className="mt-2 text-xs font-semibold text-amber-700/80">
                                        ครูที่ปรึกษาไม่ต้องเช็คชื่อหน้าเสาธงสำหรับกลุ่มนี้
                                    </div>
                                </div>
                            )}

                            {uncheckedCount > 0 && canUsePage && (
                                <p className="mt-2 text-xs font-bold text-amber-600">
                                    ยังไม่ได้เช็คชื่อ {uncheckedCount} คน
                                </p>
                            )}
                        </div>

                        {loadingStudents && (
                            <PageCard>
                                <div className="text-sm font-medium text-slate-500">
                                    กำลังโหลดรายชื่อนักเรียน...
                                </div>
                            </PageCard>
                        )}

                        {!loadingStudents && students.length === 0 && (
                            <PageCard>
                                <div className="text-sm font-medium text-slate-500">
                                    ไม่พบรายชื่อนักเรียนในกลุ่มนี้
                                </div>
                            </PageCard>
                        )}

                        {!loadingStudents &&
                            students.map((student) => (
                                <MorningAssemblyStudentCard
                                    key={student.id}
                                    student={student}
                                    record={records[student.id]}
                                    disabled={isReadOnly}
                                    exemptionDisabled={!groupRequired || !assemblyAvailable}
                                    exemptionDisabledMessage={
                                        !groupRequired
                                            ? "กลุ่มนี้ไม่ต้องเข้าแถวในภาคเรียนนี้"
                                            : !assemblyAvailable
                                            ? getAssemblyUnavailableMessage(availability)
                                            : ""
                                    }
                                    onChangeStatus={updateStudentStatus}
                                    onPreviewPhoto={setPreviewPhoto}
                                    onOpenExemption={() =>
                                        setExemptionTarget({ student })
                                    }
                                />
                            ))}
                    </section>

                    <MorningAssemblySubmitBar
                        saving={saving}
                        isSubmitted={isSubmitted}
                        isLocked={isLocked}
                        disabled={!canUsePage || loadingStudents}
                        onSave={saveRecords}
                        onSubmit={submitAssembly}
                    />
                </>
            )}

            {groups.length > 0 && activeTab === "report" && (
                <MorningAssemblyReportPanel
                    groups={groups}
                    selectedGroup={selectedGroup}
                    onChangeGroup={handleSelectGroup}
                    openMessageModal={openMessageModal}
                />
            )}

            <MorningAssemblyMessageModal
                isOpen={messageModal.isOpen}
                title={messageModal.title}
                message={messageModal.message}
                onClose={closeMessageModal}
            />

            <MorningAssemblyGroupSettingModal
                isOpen={groupSettingOpen}
                group={selectedGroup}
                setting={setting}
                saving={saving}
                onClose={() => setGroupSettingOpen(false)}
                onSave={saveGroupSetting}
            />

            <MorningAssemblyExemptionModal
                isOpen={!!exemptionTarget}
                student={exemptionTarget?.student}
                saving={saving}
                onClose={() => setExemptionTarget(null)}
                onSave={saveExemption}
                onDelete={deleteExemption}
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
