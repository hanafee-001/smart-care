import { useMemo, useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";

import AdminLayout from "@/admin/layouts/AdminLayout";
import PageCard from "@/admin/Components/PageCard";
import PageHeader from "@/admin/Components/PageHeader";
import ConfirmDeleteModal from "@/admin/Components/ConfirmDeleteModal";
import { toDateInputValue } from "@/utils/thaiDate";

import TeachingSupervisionTabs from "./Components/TeachingSupervisionTabs";
import CycleFilters from "./Components/CycleFilters";
import CycleTable from "./Components/CycleTable";
import CycleFormModal from "./Components/CycleFormModal";

const cycleFormDefaults = {
    academic_term_id: "",
    name: "",
    submission_start_date: "",
    submission_end_date: "",
    evaluation_start_date: "",
    evaluation_end_date: "",
    status: "draft",
    description: "",
};

export default function Index({
    cycles,
    academicTerms = [],
    cycleStatuses = [],
    filters,
}) {
    const { flash } = usePage().props;

    const [search, setSearch] = useState(filters?.search || "");
    const [academicTermId, setAcademicTermId] = useState(
        filters?.academic_term_id || ""
    );
    const [status, setStatus] = useState(filters?.status || "");

    const [cycleModalOpen, setCycleModalOpen] = useState(false);
    const [editingCycle, setEditingCycle] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const currentAcademicTermId = useMemo(() => {
        return academicTerms.find((term) => term.is_current)?.id || "";
    }, [academicTerms]);

    const cycleForm = useForm(cycleFormDefaults);

    const handleSearch = (event) => {
        event.preventDefault();

        router.get(
            "/admin/teaching-supervision",
            {
                search: search || undefined,
                academic_term_id: academicTermId || undefined,
                status: status || undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    const resetFilters = () => {
        setSearch("");
        setAcademicTermId("");
        setStatus("");

        router.get(
            "/admin/teaching-supervision",
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    const openCreateCycleModal = () => {
        setEditingCycle(null);
        cycleForm.clearErrors();
        cycleForm.setData({
            ...cycleFormDefaults,
            academic_term_id: currentAcademicTermId
                ? String(currentAcademicTermId)
                : "",
        });
        setCycleModalOpen(true);
    };

    const openEditCycleModal = (cycle) => {
        setEditingCycle(cycle);
        cycleForm.clearErrors();
        cycleForm.setData({
            academic_term_id: String(cycle.academic_term_id || ""),
            name: cycle.name || "",
            submission_start_date: toDateInputValue(
                cycle.submission_start_date
            ),
            submission_end_date: toDateInputValue(cycle.submission_end_date),
            evaluation_start_date: toDateInputValue(
                cycle.evaluation_start_date
            ),
            evaluation_end_date: toDateInputValue(cycle.evaluation_end_date),
            status: cycle.status || "draft",
            description: cycle.description || "",
        });
        setCycleModalOpen(true);
    };

    const closeCycleModal = () => {
        setCycleModalOpen(false);
        setEditingCycle(null);
        cycleForm.reset();
        cycleForm.clearErrors();
    };

    const submitCycle = (event) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: closeCycleModal,
        };

        if (editingCycle) {
            cycleForm.put(
                `/admin/teaching-supervision/cycles/${editingCycle.id}`,
                options
            );
            return;
        }

        cycleForm.post("/admin/teaching-supervision/cycles", options);
    };

    const confirmDelete = () => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        router.delete(
            `/admin/teaching-supervision/cycles/${deleteTarget.id}`,
            {
                preserveScroll: true,
                onSuccess: () => setDeleteTarget(null),
                onFinish: () => setDeleting(false),
            }
        );
    };

    return (
        <div className="space-y-5">
            <PageHeader
                title="นิเทศการสอน"
                description="จัดการรอบนิเทศ แบบประเมิน ชุดคณะกรรมการ และติดตามผลการดำเนินงาน"
                buttonText="เพิ่มรอบนิเทศ"
                onButtonClick={openCreateCycleModal}
                flash={flash}
            />

            {flash?.error && (
                <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 shadow-sm">
                    {flash.error}
                </div>
            )}

            <PageCard className="space-y-5">
                <TeachingSupervisionTabs activeTab="cycles" />

                <CycleFilters
                    search={search}
                    setSearch={setSearch}
                    academicTermId={academicTermId}
                    setAcademicTermId={setAcademicTermId}
                    status={status}
                    setStatus={setStatus}
                    academicTerms={academicTerms}
                    cycleStatuses={cycleStatuses}
                    onSubmit={handleSearch}
                    onReset={resetFilters}
                />

                <CycleTable
                    cycles={cycles}
                    onEdit={openEditCycleModal}
                    onDelete={setDeleteTarget}
                />
            </PageCard>

            <CycleFormModal
                isOpen={cycleModalOpen}
                form={cycleForm}
                editing={editingCycle}
                academicTerms={academicTerms}
                cycleStatuses={cycleStatuses}
                onClose={closeCycleModal}
                onSubmit={submitCycle}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title="ยืนยันการลบรอบนิเทศ"
                message={`ต้องการลบรอบนิเทศ “${deleteTarget?.name || ""}” หรือไม่?`}
                processing={deleting}
                onClose={() => !deleting && setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

Index.layout = (page) => (
    <AdminLayout title="นิเทศการสอน">{page}</AdminLayout>
);
