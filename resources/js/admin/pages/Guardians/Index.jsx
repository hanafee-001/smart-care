import { useState } from "react";
import { Head, router, useForm } from "@inertiajs/react";
import { Plus } from "lucide-react";

import AdminLayout from "@/admin/Layouts/AdminLayout";
import ConfirmDeleteModal from "@/admin/Components/ConfirmDeleteModal";

import GuardianSearch from "./Components/GuardianSearch";
import GuardianTable from "./Components/GuardianTable";
import GuardianFormModal from "./Components/GuardianFormModal";

const formDefaults = {
    citizen_id: "",
    name_prefix_id: "",
    custom_prefix: "",
    first_name: "",
    last_name: "",
    phone: "",
    email: "",
    line_id: "",
    occupation: "",
    address: "",
    is_active: true,

    students: [],

    create_user: false,
    update_user: false,
    delete_user: false,

    user_username: "",
    user_email: "",
    user_password: "",
};

export default function Index({
    guardians,
    students,
    namePrefixes,
    filters,
    flash,
}) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [search, setSearch] = useState(filters?.search || "");
    const [programFilter, setProgramFilter] = useState(
        filters?.program_filter || "",
    );
    const [studentId, setStudentId] = useState(filters?.student_id || "");

    const [deleteTarget, setDeleteTarget] = useState(null);

    const { data, setData, post, put, reset, errors, processing, clearErrors } =
        useForm(formDefaults);

    const openCreateModal = () => {
        setEditing(null);
        reset();
        clearErrors();
        setIsModalOpen(true);
    };

    const openEditModal = (guardian) => {
        setEditing(guardian);
        clearErrors();

        setData({
            citizen_id: guardian.citizen_id || "",
            name_prefix_id: guardian.name_prefix_id || "",
            custom_prefix: guardian.custom_prefix || "",
            first_name: guardian.first_name || "",
            last_name: guardian.last_name || "",
            phone: guardian.phone || "",
            email: guardian.email || "",
            line_id: guardian.line_id || "",
            occupation: guardian.occupation || "",
            address: guardian.address || "",
            is_active: guardian.is_active ?? true,
            students:
                guardian.students?.map((student) => ({
                    student_id: student.id,
                    relationship: student.pivot?.relationship || "",
                    is_primary: student.pivot?.is_primary ?? false,
                    can_receive_notification:
                        student.pivot?.can_receive_notification ?? true,
                })) || [],

            create_user: !!guardian.user,
            update_user: !!guardian.user,
            delete_user: false,

            user_username: guardian.user?.username || "",
            user_email: guardian.user?.email || "",
            user_password: "",
        });

        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditing(null);
        reset();
        clearErrors();
    };

    const handleSearch = (e) => {
        e.preventDefault();

        router.get(
            route("admin.guardians.index"),
            {
                search,
                program_filter: programFilter,
                student_id: studentId,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const clearSearch = () => {
        setSearch("");
        setProgramFilter("");
        setStudentId("");

        router.get(
            route("admin.guardians.index"),
            {},
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (editing) {
            put(`/admin/guardians/${editing.id}`, {
                preserveScroll: true,
                onSuccess: closeModal,
            });
        } else {
            post("/admin/guardians", {
                preserveScroll: true,
                onSuccess: closeModal,
            });
        }
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;

        router.delete(`/admin/guardians/${deleteTarget.id}`, {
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
                            ผู้ปกครอง
                        </h1>
                        <p className="mt-1 text-slate-600">
                            จัดการข้อมูลผู้ปกครองและเชื่อมโยงกับนักเรียน
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        <Plus size={18} />
                        เพิ่มผู้ปกครอง
                    </button>
                </div>

                {flash?.success && (
                    <div className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                        {flash.success}
                    </div>
                )}
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-xl">
                <GuardianSearch
                    search={search}
                    setSearch={setSearch}
                    students={students}
                    programFilter={programFilter}
                    setProgramFilter={setProgramFilter}
                    studentId={studentId}
                    setStudentId={setStudentId}
                    onSearch={handleSearch}
                    onClear={clearSearch}
                />

                <GuardianTable
                    guardians={guardians}
                    onEdit={openEditModal}
                    onDelete={setDeleteTarget}
                />
            </div>

            <GuardianFormModal
                isOpen={isModalOpen}
                editing={editing}
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                students={students}
                namePrefixes={namePrefixes}
                onClose={closeModal}
                onSubmit={handleSubmit}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title="ยืนยันการลบผู้ปกครอง"
                message={`ต้องการลบ "${deleteTarget?.full_name || ""}" หรือไม่?`}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

Index.layout = (page) => <AdminLayout title="ผู้ปกครอง">{page}</AdminLayout>;
