import { useState } from "react";
import { router, useForm } from "@inertiajs/react";

import AdminLayout from "@/admin/Layouts/AdminLayout";
import ConfirmDeleteModal from "@/admin/Components/ConfirmDeleteModal";
import PageHeader from "@/admin/Components/PageHeader";
import PageCard from "@/admin/Components/PageCard";

import SubjectSearch from "./Components/SubjectSearch";
import SubjectTable from "./Components/SubjectTable";
import SubjectFormModal from "./Components/SubjectFormModal";

const formDefaults = {
    department_id: "",
    subject_code: "",
    name_th: "",
    short_name_th: "",
    name_en: "",
    short_name_en: "",
    theory_hours: 0,
    practice_hours: 0,
    credit: "",
    status: "active",
    description: "",
};

export default function Index({
    subjects,
    departments,
    educationLevels,
    vocationalCategories = [],
    curriculumSections = [],
    filters = {},
    flash,
}) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const [search, setSearch] = useState(filters.search || "");
    const [departmentId, setDepartmentId] = useState(
        filters.department_id || ""
    );
    const [educationLevelId, setEducationLevelId] = useState(
        filters.education_level_id || ""
    );
    const [vocationalCategoryCode, setVocationalCategoryCode] = useState(
        filters.vocational_category_code || ""
    );
    const [subjectType, setSubjectType] = useState(
        filters.subject_type || ""
    );

    const [lastSubjectDefaults, setLastSubjectDefaults] = useState({
        department_id: "",
    });

    const {
        data,
        setData,
        post,
        put,
        reset,
        errors,
        processing,
    } = useForm(formDefaults);

    const openCreateModal = () => {
        setEditing(null);

        setData({
            ...formDefaults,
            ...lastSubjectDefaults,
        });

        setIsModalOpen(true);
    };

    const openEditModal = (subject) => {
        setEditing(subject);

        setData({
            department_id: subject.department_id || "",
            subject_code: subject.subject_code || "",
            name_th: subject.name_th || "",
            short_name_th: subject.short_name_th || "",
            name_en: subject.name_en || "",
            short_name_en: subject.short_name_en || "",
            theory_hours: subject.theory_hours ?? 0,
            practice_hours: subject.practice_hours ?? 0,
            credit: subject.credit ?? "",
            status: subject.status || "active",
            description: subject.description || "",
        });

        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditing(null);
        reset();
        setData(formDefaults);
    };

    const submitForm = (event) => {
        event.preventDefault();

        if (editing) {
            put(route("admin.subjects.update", editing.id), {
                preserveScroll: true,
                onSuccess: closeModal,
            });

            return;
        }

        post(route("admin.subjects.store"), {
            preserveScroll: true,
            onSuccess: closeModal,
        });
    };

    const submitAndContinue = (event) => {
        event.preventDefault();

        post(route("admin.subjects.store"), {
            preserveScroll: true,
            onSuccess: () => {
                resetForContinueCreate(data);
            },
        });
    };

    const handleSearch = (event) => {
        event.preventDefault();

        router.get(
            route("admin.subjects.index"),
            {
                search,
                department_id: departmentId,
                education_level_id: educationLevelId,
                vocational_category_code: vocationalCategoryCode,
                subject_type: subjectType,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const resetSearch = () => {
        setSearch("");
        setDepartmentId("");
        setEducationLevelId("");
        setVocationalCategoryCode("");
        setSubjectType("");

        router.get(
            route("admin.subjects.index"),
            {},
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const resetForContinueCreate = (latestData = data) => {
        const keepData = {
            department_id: latestData.department_id || "",
        };

        setLastSubjectDefaults(keepData);

        setData({
            ...formDefaults,
            ...keepData,
        });
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;

        router.delete(route("admin.subjects.destroy", deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
        });
    };

    return (
        <>
            <div className="space-y-6">
                <PageHeader
                    title="รายวิชา"
                    description="จัดการรายวิชาตามโครงสร้างรหัสหลักสูตร พ.ศ. 2567"
                    buttonText="เพิ่มรายวิชา"
                    onButtonClick={openCreateModal}
                    flash={flash}
                />

                <PageCard>
                    <SubjectSearch
                        search={search}
                        setSearch={setSearch}
                        departmentId={departmentId}
                        setDepartmentId={setDepartmentId}
                        educationLevelId={educationLevelId}
                        setEducationLevelId={setEducationLevelId}
                        vocationalCategoryCode={vocationalCategoryCode}
                        setVocationalCategoryCode={
                            setVocationalCategoryCode
                        }
                        subjectType={subjectType}
                        setSubjectType={setSubjectType}
                        departments={departments}
                        educationLevels={educationLevels}
                        vocationalCategories={vocationalCategories}
                        curriculumSections={curriculumSections}
                        onSubmit={handleSearch}
                        onReset={resetSearch}
                    />

                    <div className="mt-5">
                        <SubjectTable
                            subjects={subjects}
                            onEdit={openEditModal}
                            onDelete={setDeleteTarget}
                        />
                    </div>
                </PageCard>
            </div>

            <SubjectFormModal
                isOpen={isModalOpen}
                editing={editing}
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                departments={departments}
                onClose={closeModal}
                onSubmit={submitForm}
                onSubmitAndContinue={submitAndContinue}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title="ยืนยันการลบรายวิชา"
                message={`ต้องการลบ "${deleteTarget?.name_th || ""}" หรือไม่?`}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </>
    );
}

Index.layout = (page) => (
    <AdminLayout title="Subjects">{page}</AdminLayout>
);
