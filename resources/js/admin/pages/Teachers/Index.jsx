import { useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";
import AdminLayout from "../../layouts/AdminLayout";
import TeacherFormModal from "./Components/TeacherFormModal";
import TeacherTable from "./Components/TeacherTable";
import ConfirmDeleteModal from "@/admin/Components/ConfirmDeleteModal";

export default function Index({
    teachers,
    departments,
    teacherPositions = [],
    teacherRanks = [],
    filters,
}) {
    const { flash } = usePage().props;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [search, setSearch] = useState(filters?.search || "");
    const [deleteTarget, setDeleteTarget] = useState(null);

    const formDefaults = {
        user_id: "",
        citizen_id: "",
        prefix: "",
        first_name: "",
        last_name: "",
        phone: "",
        email: "",
        department_id: "",
        teacher_position_id: "",
        teacher_rank_id: "",
        is_active: true,

        create_user: false,
        update_user: false,
        delete_user: false,
        user_username: "",
        user_email: "",
        user_password: "",
    };

    const { data, setData, post, put, reset, errors, processing } =
        useForm(formDefaults);

    const openCreateModal = () => {
        setEditing(null);
        reset();
        setData(formDefaults);
        setIsModalOpen(true);
    };

    const openEditModal = (teacher) => {
        setEditing(teacher);

        setData({
            user_id: teacher.user_id || "",
            citizen_id: teacher.citizen_id || "",
            prefix: teacher.prefix || "",
            first_name: teacher.first_name || "",
            last_name: teacher.last_name || "",
            phone: teacher.phone || "",
            email: teacher.email || "",
            department_id: teacher.department_id || "",
            teacher_position_id: teacher.teacher_position_id || "",
            teacher_rank_id: teacher.teacher_rank_id || "",
            is_active: Boolean(teacher.is_active),

            create_user: false,
            update_user: false,
            delete_user: false,
            user_username: teacher.user?.username || teacher.citizen_id || "",
            user_email: teacher.user?.email || teacher.email || "",
            user_password: "",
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
            put(`/admin/teachers/${editing.id}`, {
                onSuccess: closeModal,
            });
        } else {
            post("/admin/teachers", {
                onSuccess: closeModal,
            });
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();

        router.get(
            "/admin/teachers",
            { search },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const openDeleteModal = (teacher) => {
        setDeleteTarget(teacher);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;

        router.delete(`/admin/teachers/${deleteTarget.id}`, {
            onSuccess: () => setDeleteTarget(null),
        });
    };

    return (
        <div className="space-y-6">
            <div className="rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            ครูผู้สอน
                        </h1>
                        <p className="mt-1 text-slate-600">
                            จัดการข้อมูลครู
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        + เพิ่มข้อมูลครู
                    </button>
                </div>

                {flash?.success && (
                    <div className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                        {flash.success}
                    </div>
                )}
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-xl">
                <form onSubmit={handleSearch} className="mb-5 flex gap-2">
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="ค้นหาชื่อ / เลขบัตร / เบอร์โทร / อีเมล / ตำแหน่ง / แผนก"
                        className="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
                    />

                    <button
                        type="submit"
                        className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
                    >
                        ค้นหา
                    </button>
                </form>

                <TeacherTable
                    teachers={teachers}
                    onEdit={openEditModal}
                    onDelete={openDeleteModal}
                />
            </div>

            <TeacherFormModal
                isOpen={isModalOpen}
                editing={editing}
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                departments={departments}
                teacherPositions={teacherPositions}
                teacherRanks={teacherRanks}
                onClose={closeModal}
                onSubmit={submit}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title="ยืนยันการลบข้อมูลครู"
                message={`ต้องการลบข้อมูลครู "${deleteTarget?.full_name}" หรือไม่?`}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

Index.layout = (page) => (
    <AdminLayout title="Teachers">{page}</AdminLayout>
);
