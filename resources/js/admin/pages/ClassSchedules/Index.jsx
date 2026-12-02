import { useState } from "react";
import { router, useForm } from "@inertiajs/react";

import AdminLayout from "@/admin/Layouts/AdminLayout";
import PageHeader from "@/admin/Components/PageHeader";
import PageCard from "@/admin/Components/PageCard";
import ConfirmDeleteModal from "@/admin/Components/ConfirmDeleteModal";

import ClassScheduleGridControl from "./Components/ClassScheduleGridControl";
import ClassScheduleWeeklyGrid from "./Components/ClassScheduleWeeklyGrid";
import ClassScheduleSearch from "./Components/ClassScheduleSearch";
import ClassScheduleTable from "./Components/ClassScheduleTable";
import ClassScheduleFormModal from "./Components/ClassScheduleFormModal";

const formDefaults = {
    academic_term_id: "",
    student_group_ids: [],
    subject_id: "",
    teacher_id: "",
    day_of_week: "",
    period_start: "",
    period_end: "",
    room: "",
    status: "active",
    is_active: true,
    description: "",
};

export default function Index({
    classSchedules = { data: [], links: [] },
    filters = {},
    currentTermId = "",
    academicTerms = [],
    studentGroups = [],
    subjects = [],
    teachers = [],
    flash = {},
}) {
    const defaultAcademicTermId =
        filters?.academic_term_id || currentTermId || "";

    const [viewMode, setViewMode] = useState(filters?.view_mode || "grid");

    const [search, setSearch] = useState(filters?.search || "");
    const [academicTermId, setAcademicTermId] = useState(defaultAcademicTermId);
    const [studentGroupId, setStudentGroupId] = useState(
        filters?.student_group_id || ""
    );
    const [teacherId, setTeacherId] = useState(filters?.teacher_id || "");
    const [dayOfWeek, setDayOfWeek] = useState(filters?.day_of_week || "");

    const [gridAcademicTermId, setGridAcademicTermId] =
        useState(defaultAcademicTermId);
    const [gridTeacherId, setGridTeacherId] = useState(
        filters?.teacher_id || ""
    );

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const { data, setData, post, put, reset, errors, processing } =
        useForm({
            ...formDefaults,
            academic_term_id: defaultAcademicTermId,
        });

    const switchViewMode = (mode) => {
        setViewMode(mode);

        const params =
            mode === "grid"
                ? {
                      view_mode: "grid",
                      academic_term_id: gridAcademicTermId || defaultAcademicTermId,
                      teacher_id: gridTeacherId,
                  }
                : {
                      view_mode: "table",
                      search,
                      academic_term_id: academicTermId || defaultAcademicTermId,
                      student_group_id: studentGroupId,
                      teacher_id: teacherId,
                      day_of_week: dayOfWeek,
                  };

        router.get(route("admin.class-schedules.index"), params, {
            preserveState: true,
            replace: true,
        });
    };

    const openCreateModal = () => {
        setEditing(null);
        reset();

        setData({
            ...formDefaults,
            academic_term_id:
                academicTermId || gridAcademicTermId || defaultAcademicTermId,
            teacher_id: teacherId || gridTeacherId || "",
        });

        setIsModalOpen(true);
    };

    const openCreateFromGrid = ({ day_of_week, period_start }) => {
        setEditing(null);
        reset();

        setData({
            ...formDefaults,
            academic_term_id: gridAcademicTermId || defaultAcademicTermId,
            teacher_id: gridTeacherId || "",
            day_of_week,
            period_start,
            period_end: period_start,
        });

        setIsModalOpen(true);
    };

    const openEditModal = (item) => {
        setEditing(item);

        setData({
            academic_term_id: item.academic_term_id || defaultAcademicTermId,
            subject_id: item.subject_id || "",
            teacher_id: item.teacher_id || "",
            student_group_ids:
                item.student_groups?.map((group) => group.id) || [],
            day_of_week: item.day_of_week || "",
            period_start: item.period_start || "",
            period_end: item.period_end || "",
            room: item.room || "",
            status: item.status || "active",
            is_active: item.is_active ?? true,
            description: item.description || "",
        });

        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditing(null);
        reset();
    };

    const submitForm = (e) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: closeModal,
        };

        if (editing) {
            put(route("admin.class-schedules.update", editing.id), options);
        } else {
            post(route("admin.class-schedules.store"), options);
        }
    };

    const handleTableSearch = (e) => {
        e.preventDefault();

        router.get(
            route("admin.class-schedules.index"),
            {
                view_mode: "table",
                search,
                academic_term_id: academicTermId || defaultAcademicTermId,
                student_group_id: studentGroupId,
                teacher_id: teacherId,
                day_of_week: dayOfWeek,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const resetTableSearch = () => {
        setSearch("");
        setAcademicTermId(defaultAcademicTermId);
        setStudentGroupId("");
        setTeacherId("");
        setDayOfWeek("");

        router.get(
            route("admin.class-schedules.index"),
            {
                view_mode: "table",
                academic_term_id: defaultAcademicTermId,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const handleGridLoad = (e) => {
        e.preventDefault();

        router.get(
            route("admin.class-schedules.index"),
            {
                view_mode: "grid",
                academic_term_id: gridAcademicTermId || defaultAcademicTermId,
                teacher_id: gridTeacherId,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;

        router.delete(route("admin.class-schedules.destroy", deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
        });
    };

    return (
        <>
            <div className="space-y-6">
                <PageHeader
                    title="ตารางสอน"
                    description="จัดการตารางสอน กลุ่มเรียน รายวิชา ครูผู้สอน และช่วงคาบเรียน"
                    buttonText={
                        viewMode === "table" ? "เพิ่มตารางสอน" : undefined
                    }
                    onButtonClick={
                        viewMode === "table" ? openCreateModal : undefined
                    }
                    flash={flash}
                />

                <PageCard>
                    <div className="mb-5 flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => switchViewMode("grid")}
                            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                                viewMode === "grid"
                                    ? "bg-blue-600 text-white"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                        >
                            มุมมองตารางสอน
                        </button>

                        <button
                            type="button"
                            onClick={() => switchViewMode("table")}
                            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                                viewMode === "table"
                                    ? "bg-blue-600 text-white"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                        >
                            มุมมองรายการ
                        </button>
                    </div>

                    {viewMode === "grid" ? (
                        <>
                            <ClassScheduleGridControl
                                academicTermId={gridAcademicTermId}
                                setAcademicTermId={setGridAcademicTermId}
                                teacherId={gridTeacherId}
                                setTeacherId={setGridTeacherId}
                                academicTerms={academicTerms}
                                teachers={teachers}
                                onSubmit={handleGridLoad}
                            />

                            <div className="mt-5">
                                <ClassScheduleWeeklyGrid
                                    classSchedules={classSchedules}
                                    academicTerms={academicTerms}
                                    selectedAcademicTermId={gridAcademicTermId}
                                    selectedTeacherId={gridTeacherId}
                                    onCreate={openCreateFromGrid}
                                    onEdit={openEditModal}
                                    onDelete={setDeleteTarget}
                                />
                            </div>
                        </>
                    ) : (
                        <>
                            <ClassScheduleSearch
                                search={search}
                                setSearch={setSearch}
                                academicTermId={academicTermId}
                                setAcademicTermId={setAcademicTermId}
                                studentGroupId={studentGroupId}
                                setStudentGroupId={setStudentGroupId}
                                teacherId={teacherId}
                                setTeacherId={setTeacherId}
                                dayOfWeek={dayOfWeek}
                                setDayOfWeek={setDayOfWeek}
                                academicTerms={academicTerms}
                                studentGroups={studentGroups}
                                teachers={teachers}
                                onSubmit={handleTableSearch}
                                onReset={resetTableSearch}
                            />

                            <div className="mt-5">
                                <ClassScheduleTable
                                    classSchedules={classSchedules}
                                    onEdit={openEditModal}
                                    onDelete={setDeleteTarget}
                                />
                            </div>
                        </>
                    )}
                </PageCard>
            </div>

            <ClassScheduleFormModal
                isOpen={isModalOpen}
                editing={editing}
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                academicTerms={academicTerms}
                studentGroups={studentGroups}
                subjects={subjects}
                teachers={teachers}
                onClose={closeModal}
                onSubmit={submitForm}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title="ยืนยันการลบตารางสอน"
                message={`ต้องการลบ "${
                    deleteTarget?.subject?.name_th || "รายการนี้"
                }" หรือไม่?`}
                processing={processing}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </>
    );
}

Index.layout = (page) => (
    <AdminLayout title="ตารางสอน">{page}</AdminLayout>
);