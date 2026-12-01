import { useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";
import AdminLayout from "../../layouts/AdminLayout";
import ExecutiveFormModal from "./Components/ExecutiveFormModal";
import ExecutiveTable from "./Components/ExecutiveTable";
import ConfirmDeleteModal from "@/admin/Components/ConfirmDeleteModal";

export default function Index({ executives, divisions, positions, filters }) {
    const { flash } = usePage().props;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [search, setSearch] = useState(filters?.search || "");
    const [deleteTarget, setDeleteTarget] = useState(null);

    const formDefaults = {
        executive_division_id: "",
        executive_position_id: "",
        citizen_id: "",
        prefix: "",
        first_name: "",
        last_name: "",
        phone: "",
        email: "",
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

    const openEditModal = (executive) => {
        setEditing(executive);

        setData({
            executive_division_id: executive.executive_division_id || "",
            executive_position_id: executive.executive_position_id || "",
            citizen_id: executive.citizen_id || "",
            prefix: executive.prefix || "",
            first_name: executive.first_name || "",
            last_name: executive.last_name || "",
            phone: executive.phone || "",
            email: executive.email || "",
            is_active: Boolean(executive.is_active),

            create_user: false,
            update_user: false,
            delete_user: false,
            user_username: executive.user?.username || executive.citizen_id || "",
            user_email: executive.user?.email || executive.email || "",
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
            put(`/admin/executives/${editing.id}`, {
                onSuccess: closeModal,
            });
        } else {
            post("/admin/executives", {
                onSuccess: closeModal,
            });
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();

        router.get(
            "/admin/executives",
            { search },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const openDeleteModal = (executive) => {
        setDeleteTarget(executive);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;

        router.delete(`/admin/executives/${deleteTarget.id}`, {
            onSuccess: () => setDeleteTarget(null),
        });
    };

    return (
        <div className="space-y-6">
            <div className="rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            ผู้บริหาร
                        </h1>
                        <p className="mt-1 text-slate-600">
                            จัดการข้อมูลผู้บริหาร
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        + เพิ่มผู้บริหาร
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
                        placeholder="ค้นหาชื่อ / เลขบัตร / เบอร์โทร / อีเมล / ฝ่าย / ตำแหน่ง"
                        className="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
                    />

                    <button
                        type="submit"
                        className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
                    >
                        ค้นหา
                    </button>
                </form>

                <ExecutiveTable
                    executives={executives}
                    onEdit={openEditModal}
                    onDelete={openDeleteModal}
                />
            </div>

            <ExecutiveFormModal
                isOpen={isModalOpen}
                editing={editing}
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                divisions={divisions}
                positions={positions}
                onClose={closeModal}
                onSubmit={submit}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title="ยืนยันการลบผู้บริหาร"
                message={`ต้องการลบผู้บริหาร "${deleteTarget?.full_name}" หรือไม่?`}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

Index.layout = (page) => (
    <AdminLayout title="Executives">{page}</AdminLayout>
);