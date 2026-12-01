import { useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";
import AdminLayout from "../../layouts/AdminLayout";
import ConfirmDeleteModal from "@/admin/Components/ConfirmDeleteModal";

import GroupSearch from "./Components/GroupSearch";
import GroupTable from "./Components/GroupTable";
import GroupFormModal from "./Components/GroupFormModal";

const emptyGroupForm = {
    group_code: "",
    department_id: "",
    education_level_id: "",
    program_id: "",
    entry_academic_year_id: "",
    room: "",
    status: "studying",
    advisor_ids: [],
    primary_advisor_id: "",
    is_active: true,
    description: "",
};

export default function Index({
    groups,
    departments = [],
    educationLevels = [],
    programs = [],
    academicYears = [],
    teachers = [],
    filters,
}) {
    const { flash } = usePage().props;
    const [search, setSearch] = useState(filters?.search || "");
    const [departmentId, setDepartmentId] = useState(filters?.department_id || "");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const [lastCreateContext, setLastCreateContext] = useState({
        entry_academic_year_id: "",
        education_level_id: "",
        department_id: "",
        program_id: "",
    });

    const { data, setData, post, put, reset, errors, processing } =
        useForm(emptyGroupForm);

    const buildCreateForm = (context = lastCreateContext) => ({
        ...emptyGroupForm,
        entry_academic_year_id: context.entry_academic_year_id || "",
        education_level_id: context.education_level_id || "",
        department_id: context.department_id || "",
        program_id: context.program_id || "",
    });

    const rememberCreateContext = (source = data) => {
        const context = {
            entry_academic_year_id: source.entry_academic_year_id || "",
            education_level_id: source.education_level_id || "",
            department_id: source.department_id || "",
            program_id: source.program_id || "",
        };

        setLastCreateContext(context);

        return context;
    };

    const openCreateModal = () => {
        setEditing(null);
        setData(buildCreateForm());
        setIsModalOpen(true);
    };

    const openEditModal = (group) => {
        const advisorIds = (group.advisors || []).map((teacher) =>
            String(teacher.id)
        );

        const primaryAdvisor = (group.advisors || []).find(
            (teacher) => teacher.pivot?.is_primary
        );

        setEditing(group);

        setData({
            group_code: group.group_code || "",
            department_id: group.department_id || "",
            education_level_id: group.education_level_id || "",
            program_id: group.program_id || "",
            entry_academic_year_id: group.entry_academic_year_id || "",
            room: group.room || "",
            status: group.status || "studying",
            advisor_ids: advisorIds,
            primary_advisor_id: primaryAdvisor ? String(primaryAdvisor.id) : "",
            is_active: Boolean(group.is_active),
            description: group.description || "",
        });

        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditing(null);
        reset();
    };

    const submit = (e) => {
        e.preventDefault();

        if (editing) {
            put(route("admin.groups.update", editing.id), {
                preserveScroll: true,
                onSuccess: closeModal,
            });

            return;
        }

        post(route("admin.groups.store"), {
            preserveScroll: true,
            onSuccess: () => {
                rememberCreateContext();
                closeModal();
            },
        });
    };

    const submitAndContinue = () => {
        if (editing) return;

        post(route("admin.groups.store"), {
            preserveScroll: true,
            onSuccess: () => {
                const context = rememberCreateContext();

                setEditing(null);
                setIsModalOpen(true);

                setData({
                    ...buildCreateForm(context),
                    room: "",
                    group_code: "",
                    advisor_ids: [],
                    primary_advisor_id: "",
                    description: "",
                });
            },
        });
    };

    const handleSearch = (e) => {
        e.preventDefault();

        router.get(
            route("admin.groups.index"),
            {
                search,
                department_id: departmentId,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;

        router.delete(route("admin.groups.destroy", deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
        });
    };

    return (
        <div className="space-y-6">
            <div className="rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            Groups
                        </h1>
                        <p className="mt-1 text-slate-600">
                            จัดการกลุ่มเรียน ห้องเรียน และครูที่ปรึกษา
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        + เพิ่มกลุ่มเรียน
                    </button>
                </div>

                {flash?.success && (
                    <div className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                        {flash.success}
                    </div>
                )}
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-xl">
                <GroupSearch
                    search={search}
                    setSearch={setSearch}
                    departmentId={departmentId}
                    setDepartmentId={setDepartmentId}
                    departments={departments}
                    onSubmit={handleSearch}
                />

                <GroupTable
                    groups={groups}
                    onEdit={openEditModal}
                    onDelete={setDeleteTarget}
                />
            </div>

            <GroupFormModal
                show={isModalOpen}
                editing={editing}
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                onClose={closeModal}
                onSubmit={submit}
                onSubmitContinue={submitAndContinue}
                departments={departments}
                educationLevels={educationLevels}
                programs={programs}
                academicYears={academicYears}
                teachers={teachers}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title="ยืนยันการลบกลุ่มเรียน"
                message={`ต้องการลบกลุ่มเรียน "${deleteTarget?.name_th}" หรือไม่?`}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

Index.layout = (page) => <AdminLayout title="Groups">{page}</AdminLayout>;