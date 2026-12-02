import { useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";
import AdminLayout from "../../layouts/AdminLayout";
import ConfirmDeleteModal from "../../Components/ConfirmDeleteModal";

import AcademicYearSearch from "./Components/AcademicYearSearch";
import AcademicYearTable from "./Components/AcademicYearTable";
import AcademicYearFormModal from "./Components/AcademicYearFormModal";
import AcademicTermFormModal from "./Components/AcademicTermFormModal";

export default function Index({ academicYears, filters }) {
    const { flash } = usePage().props;

    const [search, setSearch] = useState(filters?.search || "");
    const [yearModalOpen, setYearModalOpen] = useState(false);
    const [termModalOpen, setTermModalOpen] = useState(false);

    const [editingYear, setEditingYear] = useState(null);
    const [editingTerm, setEditingTerm] = useState(null);
    const [selectedYear, setSelectedYear] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const yearForm = useForm({
        name_th: "",
        name_en: "",
        is_active: true,
        description: "",
    });

    const termForm = useForm({
        term: "1",
        start_date: "",
        end_date: "",
        is_current: false,
        is_active: true,
    });

    const toDateInputValue = (date) => {
        if (!date) return "";
        return String(date).slice(0, 10);
    };

    const semesterLabel = (term) => {
        if (Number(term) === 1) return "ภาคเรียนที่ 1";
        if (Number(term) === 2) return "ภาคเรียนที่ 2";
        if (Number(term) === 3) return "ภาคฤดูร้อน";
        return "-";
    };

    const formatDate = (date) => {
        if (!date) return "-";

        return new Date(date).toLocaleDateString("th-TH", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const handleSearch = (e) => {
        e.preventDefault();

        router.get(
            "/admin/academic-years",
            { search },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const openCreateYearModal = () => {
        setEditingYear(null);

        yearForm.setData({
            name_th: "",
            name_en: "",
            is_active: true,
            description: "",
        });

        setYearModalOpen(true);
    };

    const openEditYearModal = (year) => {
        setEditingYear(year);

        yearForm.setData({
            name_th: year.name_th || "",
            name_en: year.name_en || "",
            is_active: Boolean(year.is_active),
            description: year.description || "",
        });

        setYearModalOpen(true);
    };

    const closeYearModal = () => {
        setYearModalOpen(false);
        setEditingYear(null);
        yearForm.reset();
        yearForm.clearErrors();
    };

    const submitYear = (e) => {
        e.preventDefault();

        if (editingYear) {
            yearForm.put(`/admin/academic-years/${editingYear.id}`, {
                onSuccess: closeYearModal,
            });
        } else {
            yearForm.post("/admin/academic-years", {
                onSuccess: closeYearModal,
            });
        }
    };

    const openCreateTermModal = (year) => {
        setSelectedYear(year);
        setEditingTerm(null);

        termForm.setData({
            term: "1",
            start_date: "",
            end_date: "",
            is_current: false,
            is_active: true,
        });

        setTermModalOpen(true);
    };

    const openEditTermModal = (term, year) => {
        setSelectedYear(year);
        setEditingTerm(term);

        termForm.setData({
            term: String(term.term || "1"),
            start_date: toDateInputValue(term.start_date),
            end_date: toDateInputValue(term.end_date),
            is_current: Boolean(term.is_current),
            is_active: Boolean(term.is_active),
        });

        setTermModalOpen(true);
    };

    const closeTermModal = () => {
        setTermModalOpen(false);
        setSelectedYear(null);
        setEditingTerm(null);
        termForm.reset();
        termForm.clearErrors();
    };

    const submitTerm = (e) => {
        e.preventDefault();

        if (editingTerm) {
            termForm.put(`/admin/academic-terms/${editingTerm.id}`, {
                onSuccess: closeTermModal,
            });
        } else {
            termForm.post(`/admin/academic-years/${selectedYear.id}/terms`, {
                onSuccess: closeTermModal,
            });
        }
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;

        const url =
            deleteTarget.type === "year"
                ? `/admin/academic-years/${deleteTarget.id}`
                : `/admin/academic-terms/${deleteTarget.id}`;

        router.delete(url, {
            onSuccess: () => setDeleteTarget(null),
        });
    };

    const setCurrentTerm = (term) => {
        router.patch(`/admin/academic-terms/${term.id}/set-current`, {}, {
            preserveScroll: true,
        });
    };

    return (
        <div className="space-y-6">
            <div className="rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            Academic Years
                        </h1>
                        <p className="mt-1 text-slate-600">
                            จัดการปีการศึกษาและภาคเรียน
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateYearModal}
                        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        + เพิ่มปีการศึกษา
                    </button>
                </div>

                {flash?.success && (
                    <div className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                        {flash.success}
                    </div>
                )}
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-xl">
                <AcademicYearSearch
                    search={search}
                    setSearch={setSearch}
                    onSubmit={handleSearch}
                />

                <AcademicYearTable
                    academicYears={academicYears}
                    semesterLabel={semesterLabel}
                    formatDate={formatDate}
                    onCreateTerm={openCreateTermModal}
                    onEditYear={openEditYearModal}
                    onEditTerm={openEditTermModal}
                    onSetCurrentTerm={setCurrentTerm}
                    setDeleteTarget={setDeleteTarget}
                />
            </div>

            {yearModalOpen && (
                <AcademicYearFormModal
                    form={yearForm}
                    editing={editingYear}
                    onClose={closeYearModal}
                    onSubmit={submitYear}
                />
            )}

            {termModalOpen && (
                <AcademicTermFormModal
                    form={termForm}
                    selectedYear={selectedYear}
                    editing={editingTerm}
                    onClose={closeTermModal}
                    onSubmit={submitTerm}
                />
            )}

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title={
                    deleteTarget?.type === "year"
                        ? "ยืนยันการลบปีการศึกษา"
                        : "ยืนยันการลบภาคเรียน"
                }
                message={`ต้องการลบ "${deleteTarget?.name || ""}" หรือไม่?`}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

Index.layout = (page) => (
    <AdminLayout title="Academic Years">{page}</AdminLayout>
);