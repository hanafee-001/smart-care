import { useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";
import AdminLayout from "../../layouts/AdminLayout";
import ConfirmDeleteModal from "../../Components/ConfirmDeleteModal";
import UserSearch from "./Components/UserSearch";
import UserTable from "./Components/UserTable";
import UserAccessDrawer from "./Components/UserAccessDrawer";
import UserFormModal from "./Components/UserFormModal";

const formDefaults = {
    name: "",
    username: "",
    email: "",
    password: "",
    roles: [],
};

export default function Index({ users, roles, filters, canManageProgrammer }) {
    const { flash, auth } = usePage().props;
    const [accessUser, setAccessUser] = useState(null);
    const canInspectAccess = auth?.user?.roles?.includes("programmer") && auth?.user?.permissions?.includes("users.view");

    const [search, setSearch] = useState(filters?.search || "");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [selectedRoles, setSelectedRoles] = useState(filters?.roles || []);

    const form = useForm(formDefaults);

    function handleSearch(e) {
        e.preventDefault();

        router.get(
            route("admin.users.index"),
            {
                search,
                roles: selectedRoles,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    }

    function openCreateModal() {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setIsModalOpen(true);
    }

    function openEditModal(user) {
        setEditing(user);
        form.clearErrors();

        form.setData({
            name: user.name || "",
            username: user.username || "",
            email: user.email || "",
            password: "",
            roles: user.roles?.map((role) => role.name) || [],
        });

        setIsModalOpen(true);
    }

    function closeModal() {
        setIsModalOpen(false);
        setEditing(null);
        form.reset();
        form.clearErrors();
    }

    function submitForm(e) {
        e.preventDefault();

        if (editing) {
            form.put(route("admin.users.update", editing.id), {
                preserveScroll: true,
                onSuccess: closeModal,
            });
        } else {
            form.post(route("admin.users.store"), {
                preserveScroll: true,
                onSuccess: closeModal,
            });
        }
    }

    function confirmDelete() {
        if (!deleteTarget) return;

        router.delete(route("admin.users.destroy", deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
        });
    }

    return (
        <div className="space-y-6">
            <div className="rounded-2xl bg-white p-4 shadow-xl">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            จัดการผู้ใช้งาน
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            จัดการบัญชีผู้ใช้และกำหนดบทบาทการใช้งานระบบ
                        </p>
                    </div>

                    {canInspectAccess && <a href="/admin/access-audit" className="rounded-xl border border-slate-300 px-4 py-2 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">ประวัติการกำหนดสิทธิ์</a>}
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        + เพิ่มผู้ใช้งาน
                    </button>
                </div>

                {flash?.success && (
                    <div className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                        {flash.success}
                    </div>
                )}

                <UserSearch
                    search={search}
                    setSearch={setSearch}
                    roles={roles}
                    selectedRoles={selectedRoles}
                    setSelectedRoles={setSelectedRoles}
                    onSubmit={handleSearch}
                />

                <UserTable
                    users={users}
                    canManageProgrammer={canManageProgrammer}
                    onEdit={openEditModal}
                    onAccess={canInspectAccess ? setAccessUser : null}
                    onDelete={setDeleteTarget}
                />
            </div>

            {accessUser && <UserAccessDrawer key={accessUser.id} user={accessUser} onClose={() => setAccessUser(null)} />}

            <UserFormModal
                isOpen={isModalOpen}
                editing={editing}
                form={form}
                roles={roles}
                onClose={closeModal}
                onSubmit={submitForm}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title="ยืนยันการลบผู้ใช้งาน"
                message={`ต้องการลบ "${deleteTarget?.name || ""}" หรือไม่?`}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

Index.layout = (page) => (
    <AdminLayout title="จัดการผู้ใช้งาน">{page}</AdminLayout>
);