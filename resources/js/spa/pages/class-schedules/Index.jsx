import { useEffect, useMemo, useState } from "react";

import {
    CalendarClock as IconCalendarClock,
    LayoutGrid as IconGrid,
    List as IconList,
    Plus as IconPlus,
    FileUp as IconFileUp,
} from "lucide-react";

import PageHeader from "@/spa/components/user/PageHeader";
import PageCard from "@/spa/components/user/PageCard";

import TeacherClassScheduleGridControl from "./components/TeacherClassScheduleGridControl";
import TeacherClassScheduleWeeklyGrid from "./components/TeacherClassScheduleWeeklyGrid";
import TeacherClassScheduleTable from "./components/TeacherClassScheduleTable";
import TeacherClassScheduleMobileGrid from "./components/TeacherClassScheduleMobileGrid";
import TeacherClassScheduleFormModal from "./components/TeacherClassScheduleFormModal";
import TeacherSchedulePdfImportModal from "./components/TeacherSchedulePdfImportModal";
import ConfirmActionModal from "./components/ConfirmActionModal";

const formDefaults = {
    academic_term_id: "",
    student_group_ids: [],
    subject_id: "",
    day_of_week: "",
    period_start: "",
    period_end: "",
    room: "",
    status: "active",
    is_active: true,
    description: "",
};

export default function TeacherClassScheduleIndex() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [errors, setErrors] = useState({});

    const [viewMode, setViewMode] = useState("grid");

    const [teacher, setTeacher] = useState(null);

    const [academicTerms, setAcademicTerms] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [studentGroups, setStudentGroups] = useState([]);
    const [classSchedules, setClassSchedules] = useState([]);

    const [academicTermId, setAcademicTermId] = useState("");

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isPdfImportOpen, setIsPdfImportOpen] = useState(false);
    const [editing, setEditing] = useState(null);

    const [formData, setFormData] = useState(formDefaults);

    const [deleteTarget, setDeleteTarget] = useState(null);

    const setData = (key, value) => {
        if (typeof key === "object") {
            setFormData(key);
            return;
        }

        setFormData((current) => ({
            ...current,
            [key]: value,
        }));
    };

    const loadData = async (termId = academicTermId, options = {}) => {
        const silent = options.silent ?? false;

        if (!silent) {
            setLoading(true);
        }

        setErrors({});

        try {
            const response = await window.axios.get(
                "/api/teacher/class-schedules",
                {
                    params: {
                        academic_term_id: termId || undefined,
                    },
                }
            );

            const payload = response.data;

            setTeacher(payload.teacher || null);
            setAcademicTerms(payload.academic_terms || []);
            setSubjects(payload.subjects || []);
            setStudentGroups(payload.student_groups || []);
            setClassSchedules(payload.class_schedules || []);

            setAcademicTermId(String(payload.current_term_id || termId || ""));
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "โหลดข้อมูลตารางสอนไม่สำเร็จ"
            );
        } finally {
            if (!silent) {
                setLoading(false);
            }
        }
    };

    useEffect(() => {
        loadData("");

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const selectedTerm = useMemo(() => {
        return academicTerms.find(
            (term) => Number(term.id) === Number(academicTermId)
        );
    }, [academicTerms, academicTermId]);

    const filteredSchedules = useMemo(() => {
        return classSchedules.filter(
            (item) =>
                Number(item.academic_term_id) ===
                Number(academicTermId)
        );
    }, [classSchedules, academicTermId]);

    const openCreateModal = () => {
        setEditing(null);

        setErrors({});

        setFormData({
            ...formDefaults,
            academic_term_id: academicTermId || "",
        });

        setIsModalOpen(true);
    };

    const openCreateFromGrid = ({
        day_of_week,
        period_start,
    }) => {
        setEditing(null);

        setErrors({});

        setFormData({
            ...formDefaults,
            academic_term_id: academicTermId || "",
            day_of_week,
            period_start,
            period_end: period_start,
        });

        setIsModalOpen(true);
    };

    const openEditModal = (item) => {
        setEditing(item);

        setErrors({});

        setFormData({
            academic_term_id:
                item.academic_term_id || "",

            student_group_ids:
                item.student_groups?.map(
                    (group) => group.id
                ) || [],

            subject_id: item.subject_id || "",

            day_of_week: item.day_of_week || "",

            period_start:
                item.period_start || "",

            period_end:
                item.period_end || "",

            room: item.room || "",

            status: item.status || "active",

            is_active:
                item.is_active ?? true,

            description:
                item.description || "",
        });

        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);

        setEditing(null);

        setErrors({});

        setFormData(formDefaults);
    };

    const submitForm = async (event) => {
        event.preventDefault();

        setSaving(true);

        setErrors({});

        setMessage("");

        try {
            const url = editing
                ? `/api/teacher/class-schedules/${editing.id}`
                : "/api/teacher/class-schedules";

            const method = editing
                ? "put"
                : "post";

            const response =
                await window.axios[method](
                    url,
                    formData
                );
            setMessage(response.data?.message || "บันทึกข้อมูลเรียบร้อยแล้ว");

            closeModal();

            await loadData(formData.academic_term_id || academicTermId, {
                silent: true,
            });
        } catch (error) {
            if (
                error.response?.status === 422
            ) {
                setErrors(
                    error.response.data.errors || {}
                );

                return;
            }

            setMessage(
                error.response?.data?.message ||
                    "บันทึกข้อมูลไม่สำเร็จ"
            );
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;

        setSaving(true);

        setMessage("");

        try {
            const response =
                await window.axios.delete(
                    `/api/teacher/class-schedules/${deleteTarget.id}`
                );

            setMessage(
                response.data?.message ||
                    "ลบข้อมูลเรียบร้อยแล้ว"
            );

            setDeleteTarget(null);

            // await loadData(academicTermId);
            await loadData(academicTermId, {
                silent: true,
            });
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "ลบข้อมูลไม่สำเร็จ"
            );
        } finally {
            setSaving(false);
        }
    };

    // Modal เรียก callback เมื่อ commit สำเร็จ: โหลดข้อมูลตามภาคเรียนเดิมอีกครั้ง
    const handlePdfImported = async () => {
        await loadData(academicTermId, { silent: true });
        setMessage("นำเข้าตารางสอนจาก PDF เรียบร้อยแล้ว");
    };

    return (
        <div className="space-y-6 pb-8">
            <PageHeader
                icon={IconCalendarClock}
                title="ตารางสอนของฉัน"
                eyebrow="My Schedule"
                description="จัดตารางสอนของคุณครูลงระบบ"
                badge={
                    teacher?.full_name ||
                    "ครูผู้สอน"
                }
            />

            {message && (
                <div className="rounded-2xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700">
                    {message}
                </div>
            )}

            <PageCard>
                {/* วางปุ่มในพื้นที่หน้าตารางสอนโดยตรง ไม่พึ่ง PageHeader.action
                    Backend เป็นผู้ตรวจ permission: teacher-class-schedules.create */}
                <div className="mb-5 flex flex-wrap items-center justify-end gap-2 border-b border-slate-100 pb-4">
                    <button
                        type="button"
                        onClick={() => {
                            setMessage("");
                            setIsPdfImportOpen(true);
                        }}
                        disabled={!academicTermId || loading || saving}
                        title={!academicTermId ? "กรุณาเลือกภาคเรียนก่อน" : "นำเข้าตารางสอนจากไฟล์ PDF"}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <IconFileUp size={18} />
                        นำเข้าจาก PDF
                    </button>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        disabled={loading || saving || !academicTermId}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <IconPlus size={18} />
                        เพิ่มตารางสอน
                    </button>
                </div>

                <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                    <div className="grid flex-1 gap-2 md:max-w-xl">
                        <label className="text-sm font-bold text-slate-600">
                            ภาคเรียน
                        </label>

                        <select
                            value={academicTermId}
                            onChange={(event) => {
                                const value = event.target.value;
                                setAcademicTermId(value);
                                loadData(value);
                            }}
                            className="h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                        >
                            <option value="">-- เลือกภาคเรียน --</option>

                            {academicTerms.map((term) => (
                                <option key={term.id} value={term.id}>
                                    {term.academic_year?.name_th}/{term.term}
                                    {term.is_current ? " · ปัจจุบัน" : ""}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                        <div className="rounded-2xl bg-blue-50 px-4 py-3 text-sm font-bold text-blue-700">
                            ภาคเรียนที่เลือก:{" "}
                            {selectedTerm
                                ? `${selectedTerm.academic_year?.name_th}/${selectedTerm.term}`
                                : "-"}
                        </div>

                        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
                            <button
                                type="button"
                                onClick={() => setViewMode("grid")}
                                className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition ${
                                    viewMode === "grid"
                                        ? "bg-white text-blue-700 shadow-sm"
                                        : "text-slate-500 hover:text-slate-700"
                                }`}
                            >
                                <IconGrid size={18} />
                                ตาราง
                            </button>

                            <button
                                type="button"
                                onClick={() => setViewMode("table")}
                                className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition ${
                                    viewMode === "table"
                                        ? "bg-white text-blue-700 shadow-sm"
                                        : "text-slate-500 hover:text-slate-700"
                                }`}
                            >
                                <IconList size={18} />
                                รายการ
                            </button>
                        </div>
                    </div>
                </div>

                <div className="mt-5">

                    {loading ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
                            กำลังโหลดตารางสอน...
                        </div>
                    ) : viewMode === "grid" ? (
                        <>
                            <TeacherClassScheduleMobileGrid
                                classSchedules={filteredSchedules}
                                onCreate={openCreateFromGrid}
                                onEdit={openEditModal}
                                onDelete={setDeleteTarget}
                            />

                            <div className="hidden lg:block">
                                <TeacherClassScheduleWeeklyGrid
                                    classSchedules={filteredSchedules}
                                    selectedTerm={selectedTerm}
                                    onCreate={openCreateFromGrid}
                                    onEdit={openEditModal}
                                    onDelete={setDeleteTarget}
                                />
                            </div>
                        </>
                        // <TeacherClassScheduleWeeklyGrid
                        //     classSchedules={
                        //         filteredSchedules
                        //     }
                        //     selectedTerm={
                        //         selectedTerm
                        //     }
                        //     onCreate={
                        //         openCreateFromGrid
                        //     }
                        //     onEdit={openEditModal}
                        //     onDelete={
                        //         setDeleteTarget
                        //     }
                        // />
                    ) : (
                        <TeacherClassScheduleTable
                            classSchedules={
                                filteredSchedules
                            }
                            onEdit={openEditModal}
                            onDelete={
                                setDeleteTarget
                            }
                        />
                    )}
                </div>
            </PageCard>

            <TeacherClassScheduleFormModal
                isOpen={isModalOpen}
                editing={editing}
                data={formData}
                setData={setData}
                errors={errors}
                processing={saving}
                academicTerms={academicTerms}
                studentGroups={studentGroups}
                subjects={subjects}
                teacher={teacher}
                onClose={closeModal}
                onSubmit={submitForm}
            />

            <TeacherSchedulePdfImportModal
                isOpen={isPdfImportOpen}
                onClose={() => setIsPdfImportOpen(false)}
                academicTermId={academicTermId}
                onImported={handlePdfImported}
            />

            <ConfirmActionModal
                isOpen={!!deleteTarget}
                title="ยืนยันการลบตารางสอน"
                message={`ต้องการลบ "${
                    deleteTarget?.subject
                        ?.name_th || "รายการนี้"
                }" หรือไม่?`}
                processing={saving}
                onClose={() =>
                    setDeleteTarget(null)
                }
                onConfirm={confirmDelete}
            />
        </div>
    );
}