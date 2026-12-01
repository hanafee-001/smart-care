import { useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";
import AdminLayout from "../../layouts/AdminLayout";
import ProgramFormModal from "./Components/ProgramFormModal";
import ProgramTable from "./Components/ProgramTable";
import ConfirmDeleteModal from "@/admin/Components/ConfirmDeleteModal";
import PageHeader from "@/admin/Components/PageHeader";
import PageCard from "@/admin/Components/PageCard";
import SearchBar from "@/admin/Components/SearchBar";

export default function Index({
    programs,
    departments,
    educationLevels,
    filters,
}) {
    const { flash } = usePage().props;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [search, setSearch] = useState(filters?.search || "");
    const [deleteTarget, setDeleteTarget] = useState(null);

    const formDefaults = {
        department_id: "",
        education_level_id: "",
        code: "",
        name_th: "",
        short_name_th: "",
        name_en: "",
        short_name_en: "",
        is_active: true,
        description: "",
    };

    const { data, setData, post, put, reset, errors, processing } =
        useForm(formDefaults);

    const openCreateModal = () => {
        setEditing(null);
        reset();
        setData(formDefaults);
        setIsModalOpen(true);
    };

    const openEditModal = (program) => {
        setEditing(program);

        setData({
            department_id: program.department_id || "",
            education_level_id: program.education_level_id || "",
            code: program.code || "",
            name_th: program.name_th || "",
            short_name_th: program.short_name_th || "",
            name_en: program.name_en || "",
            short_name_en: program.short_name_en || "",
            is_active: Boolean(program.is_active),
            description: program.description || "",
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
            put(`/admin/programs/${editing.id}`, {
                onSuccess: closeModal,
            });
        } else {
            post("/admin/programs", {
                onSuccess: closeModal,
            });
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();

        router.get(
            "/admin/programs",
            { search },
            {
                preserveState: true,
                replace: true,
            },
        );
    };

    const openDeleteModal = (program) => {
        setDeleteTarget(program);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;

        router.delete(`/admin/programs/${deleteTarget.id}`, {
            onSuccess: () => setDeleteTarget(null),
        });
    };
    // const handleDelete = (program) => {
    //     if (confirm(`ต้องการลบสาขาวิชา "${program.name_th}" หรือไม่?`)) {
    //         router.delete(`/admin/programs/${program.id}`);
    //     }
    // };

    return (
        <div className="space-y-6">
            <PageHeader
                title="สาขาวิชา"
                description="จัดการข้อมูลสาขาวิชาในแต่ละแผนก"
                buttonText="เพิ่มสาขาวิชา"
                onButtonClick={openCreateModal}
                flash={flash}
            />

            <PageCard>
                <SearchBar
                    value={search}
                    onChange={setSearch}
                    onSubmit={handleSearch}
                    placeholder="ค้นหารหัส / ชื่อสาขาวิชา / แผนก"
                />

                <ProgramTable
                    programs={programs}
                    onEdit={openEditModal}
                    onDelete={openDeleteModal}
                />
            </PageCard>

            <ProgramFormModal
                isOpen={isModalOpen}
                editing={editing}
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                departments={departments}
                educationLevels={educationLevels}
                onClose={closeModal}
                onSubmit={submit}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title="ยืนยันการลบสาขาวิชา"
                message={`ต้องการลบสาขาวิชา "${deleteTarget?.name_th}" หรือไม่?`}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

Index.layout = (page) => <AdminLayout title="Programs">{page}</AdminLayout>;
