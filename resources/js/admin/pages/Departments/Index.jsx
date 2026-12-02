import { useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";

import AdminLayout from "../../layouts/AdminLayout";
import ConfirmDeleteModal from "@/admin/Components/ConfirmDeleteModal";

import DepartmentSearch from "./Components/DepartmentSearch";
import DepartmentTable from "./Components/DepartmentTable";
import DepartmentFormModal from "./Components/DepartmentFormModal";

const formDefaults = {
    code: "",
    name_th: "",
    short_name_th: "",
    name_en: "",
    short_name_en: "",
    phone: "",
    email: "",
    is_active: true,
    description: "",
};

export default function Index({ departments, filters }) {
    const { flash } = usePage().props;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [search, setSearch] = useState(filters?.search || "");
    const [deleteTarget, setDeleteTarget] = useState(null);

    const { data, setData, post, put, reset, errors, processing } =
        useForm(formDefaults);

    const openCreateModal = () => {
        setEditing(null);
        reset();
        setData({ ...formDefaults });
        setIsModalOpen(true);
    };

    const openEditModal = (department) => {
        setEditing(department);

        setData({
            code: department.code || "",
            name_th: department.name_th || "",
            short_name_th: department.short_name_th || "",
            name_en: department.name_en || "",
            short_name_en: department.short_name_en || "",
            phone: department.phone || "",
            email: department.email || "",
            is_active: Boolean(department.is_active),
            description: department.description || "",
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
            put(`/admin/departments/${editing.id}`, {
                onSuccess: closeModal,
            });

            return;
        }

        post("/admin/departments", {
            onSuccess: closeModal,
        });
    };

    const handleSearch = (e) => {
        e.preventDefault();

        router.get(
            "/admin/departments",
            { search },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const openDeleteModal = (department) => {
        setDeleteTarget(department);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;

        router.delete(`/admin/departments/${deleteTarget.id}`, {
            onSuccess: () => setDeleteTarget(null),
        });
    };

    return (
        <div className="space-y-6">
            <div className="rounded-2xl bg-white p-4 shadow-xl md:p-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            แผนกวิชา
                        </h1>

                        <p className="mt-1 text-sm text-slate-600 md:text-base">
                            จัดการข้อมูลแผนกวิชาในสถานศึกษา
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 md:py-2"
                    >
                        + เพิ่มแผนกวิชา
                    </button>
                </div>

                {flash?.success && (
                    <div className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                        {flash.success}
                    </div>
                )}
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-xl md:p-6">
                <DepartmentSearch
                    search={search}
                    setSearch={setSearch}
                    onSubmit={handleSearch}
                />

                <DepartmentTable
                    departments={departments}
                    onEdit={openEditModal}
                    onDelete={openDeleteModal}
                />
            </div>

            <DepartmentFormModal
                isOpen={isModalOpen}
                editing={editing}
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                onClose={closeModal}
                onSubmit={submit}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title="ยืนยันการลบแผนกวิชา"
                message={`ต้องการลบแผนกวิชา "${deleteTarget?.name_th || ""}" หรือไม่?`}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

Index.layout = (page) => (
    <AdminLayout title="Departments">{page}</AdminLayout>
);