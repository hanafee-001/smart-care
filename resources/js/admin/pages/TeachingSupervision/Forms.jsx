import { useMemo, useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";
import { Copy, FileCheck2, Plus } from "lucide-react";

import AdminLayout from "@/admin/layouts/AdminLayout";
import PageCard from "@/admin/Components/PageCard";
import PageHeader from "@/admin/Components/PageHeader";
import ConfirmActionModal from "@/admin/Components/ConfirmActionModal";
import ConfirmDeleteModal from "@/admin/Components/ConfirmDeleteModal";

import TeachingSupervisionTabs from "./Components/TeachingSupervisionTabs";
import FormCycleSelector from "./Components/FormCycleSelector";
import EvaluationFormBuilder from "./Components/EvaluationFormBuilder";
import SectionFormModal from "./Components/SectionFormModal";
import ItemFormModal from "./Components/ItemFormModal";
import CopyFormModal from "./Components/CopyFormModal";

const sectionDefaults = {
    title: "",
    description: "",
    is_active: true,
};

const itemDefaults = {
    item_no: "",
    description: "",
    requires_note: false,
    note_label: "",
    weight: "1.00",
    is_active: true,
};

export default function Forms({
    cycles = [],
    selectedCycle = null,
    sourceCycles = [],
}) {
    const { flash } = usePage().props;

    const [sectionModalOpen, setSectionModalOpen] = useState(false);
    const [itemModalOpen, setItemModalOpen] = useState(false);
    const [copyModalOpen, setCopyModalOpen] = useState(false);
    const [seedConfirmOpen, setSeedConfirmOpen] = useState(false);
    const [editingSection, setEditingSection] = useState(null);
    const [editingItem, setEditingItem] = useState(null);
    const [selectedSection, setSelectedSection] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [actionProcessing, setActionProcessing] = useState(false);

    const sectionForm = useForm(sectionDefaults);
    const itemForm = useForm(itemDefaults);
    const copyForm = useForm({ source_cycle_id: "" });

    const totalItems = useMemo(() => {
        return (selectedCycle?.sections || []).reduce(
            (total, section) => total + (section.items?.length || 0),
            0
        );
    }, [selectedCycle]);

    const nextItemNo = useMemo(() => {
        const numericItems = (selectedCycle?.sections || [])
            .flatMap((section) => section.items || [])
            .map((item) => Number(item.item_no))
            .filter(Number.isFinite);

        if (!numericItems.length) return String(totalItems + 1);

        return String(Math.max(...numericItems) + 1);
    }, [selectedCycle, totalItems]);

    const canEdit = selectedCycle && !selectedCycle.is_form_locked;
    const hasSections = (selectedCycle?.sections || []).length > 0;

    const handleCycleChange = (cycleId) => {
        router.get(
            "/admin/teaching-supervision/forms",
            { cycle_id: cycleId },
            {
                preserveScroll: true,
                replace: true,
            }
        );
    };

    const openCreateSection = () => {
        setEditingSection(null);
        sectionForm.clearErrors();
        sectionForm.setData(sectionDefaults);
        setSectionModalOpen(true);
    };

    const openEditSection = (section) => {
        setEditingSection(section);
        sectionForm.clearErrors();
        sectionForm.setData({
            title: section.title || "",
            description: section.description || "",
            is_active: Boolean(section.is_active),
        });
        setSectionModalOpen(true);
    };

    const closeSectionModal = () => {
        setSectionModalOpen(false);
        setEditingSection(null);
        sectionForm.reset();
        sectionForm.clearErrors();
    };

    const submitSection = (event) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: closeSectionModal,
        };

        if (editingSection) {
            sectionForm.put(
                `/admin/teaching-supervision/form-sections/${editingSection.id}`,
                options
            );
            return;
        }

        sectionForm.post(
            `/admin/teaching-supervision/cycles/${selectedCycle.id}/form-sections`,
            options
        );
    };

    const openCreateItem = (section) => {
        setSelectedSection(section);
        setEditingItem(null);
        itemForm.clearErrors();
        itemForm.setData({
            ...itemDefaults,
            item_no: nextItemNo,
        });
        setItemModalOpen(true);
    };

    const openEditItem = (item, section) => {
        setSelectedSection(section);
        setEditingItem(item);
        itemForm.clearErrors();
        itemForm.setData({
            item_no: item.item_no || "",
            description: item.description || "",
            requires_note: Boolean(item.requires_note),
            note_label: item.note_label || "",
            weight: String(item.weight ?? "1.00"),
            is_active: Boolean(item.is_active),
        });
        setItemModalOpen(true);
    };

    const closeItemModal = () => {
        setItemModalOpen(false);
        setSelectedSection(null);
        setEditingItem(null);
        itemForm.reset();
        itemForm.clearErrors();
    };

    const submitItem = (event) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: closeItemModal,
        };

        if (editingItem) {
            itemForm.put(
                `/admin/teaching-supervision/form-items/${editingItem.id}`,
                options
            );
            return;
        }

        itemForm.post(
            `/admin/teaching-supervision/form-sections/${selectedSection.id}/items`,
            options
        );
    };

    const moveSection = (section, direction) => {
        router.patch(
            `/admin/teaching-supervision/form-sections/${section.id}/move`,
            { direction },
            { preserveScroll: true }
        );
    };

    const moveItem = (item, direction) => {
        router.patch(
            `/admin/teaching-supervision/form-items/${item.id}/move`,
            { direction },
            { preserveScroll: true }
        );
    };

    const confirmDelete = () => {
        if (!deleteTarget || actionProcessing) return;

        setActionProcessing(true);

        const url =
            deleteTarget.type === "section"
                ? `/admin/teaching-supervision/form-sections/${deleteTarget.id}`
                : `/admin/teaching-supervision/form-items/${deleteTarget.id}`;

        router.delete(url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setActionProcessing(false),
        });
    };

    const seedDefaultForm = () => {
        if (!selectedCycle || actionProcessing) return;

        setActionProcessing(true);
        router.post(
            `/admin/teaching-supervision/cycles/${selectedCycle.id}/forms/seed-default`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => setSeedConfirmOpen(false),
                onFinish: () => setActionProcessing(false),
            }
        );
    };

    const openCopyModal = () => {
        copyForm.clearErrors();
        copyForm.setData("source_cycle_id", "");
        setCopyModalOpen(true);
    };

    const closeCopyModal = () => {
        setCopyModalOpen(false);
        copyForm.reset();
        copyForm.clearErrors();
    };

    const submitCopy = (event) => {
        event.preventDefault();

        copyForm.post(
            `/admin/teaching-supervision/cycles/${selectedCycle.id}/forms/copy`,
            {
                preserveScroll: true,
                onSuccess: closeCopyModal,
            }
        );
    };

    return (
        <div className="space-y-5">
            <PageHeader
                title="นิเทศการสอน"
                description="กำหนดหัวข้อและรายการแบบประเมินแยกตามรอบนิเทศ"
                flash={flash}
            />

            {flash?.error && (
                <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 shadow-sm">
                    {flash.error}
                </div>
            )}

            <PageCard className="space-y-5">
                <TeachingSupervisionTabs activeTab="forms" />

                <FormCycleSelector
                    cycles={cycles}
                    selectedCycle={selectedCycle}
                    onCycleChange={handleCycleChange}
                />

                {!selectedCycle ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
                        กรุณาสร้างหรือเลือกรอบนิเทศก่อนจัดการแบบประเมิน
                    </div>
                ) : (
                    <>
                        <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-4">
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                <div>
                                    <h2 className="font-bold text-slate-800">
                                        {selectedCycle.name}
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-600">
                                        {selectedCycle.academic_term_label} · สถานะ {selectedCycle.status_label}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        {selectedCycle.sections.length} ด้าน · {totalItems} รายการประเมิน
                                    </p>
                                </div>

                                {canEdit && (
                                    <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:justify-end">
                                        {!hasSections && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => setSeedConfirmOpen(true)}
                                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                                                >
                                                    <FileCheck2 size={17} />
                                                    ใช้แบบประเมินเริ่มต้น
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={openCopyModal}
                                                    disabled={!sourceCycles.length}
                                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
                                                >
                                                    <Copy size={17} />
                                                    คัดลอกจากรอบอื่น
                                                </button>
                                            </>
                                        )}

                                        <button
                                            type="button"
                                            onClick={openCreateSection}
                                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                                        >
                                            <Plus size={17} /> เพิ่มหัวข้อ
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {selectedCycle.is_form_locked && (
                            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                                แบบประเมินนี้เปิดดูได้อย่างเดียว เพราะรอบนิเทศไม่ได้อยู่ในสถานะร่าง หรือมีผลประเมินอ้างอิงแล้ว
                            </div>
                        )}

                        <EvaluationFormBuilder
                            cycle={selectedCycle}
                            onCreateSection={openCreateSection}
                            onEditSection={openEditSection}
                            onDeleteSection={(section) =>
                                setDeleteTarget({
                                    type: "section",
                                    id: section.id,
                                    name: section.title,
                                })
                            }
                            onMoveSection={moveSection}
                            onCreateItem={openCreateItem}
                            onEditItem={openEditItem}
                            onDeleteItem={(item, section) =>
                                setDeleteTarget({
                                    type: "item",
                                    id: item.id,
                                    name: `ข้อ ${item.item_no} ใน ${section.title}`,
                                })
                            }
                            onMoveItem={moveItem}
                        />
                    </>
                )}
            </PageCard>

            <SectionFormModal
                isOpen={sectionModalOpen}
                form={sectionForm}
                editing={editingSection}
                onClose={closeSectionModal}
                onSubmit={submitSection}
            />

            <ItemFormModal
                isOpen={itemModalOpen}
                form={itemForm}
                editing={editingItem}
                section={selectedSection}
                onClose={closeItemModal}
                onSubmit={submitItem}
            />

            <CopyFormModal
                isOpen={copyModalOpen}
                form={copyForm}
                sourceCycles={sourceCycles}
                onClose={closeCopyModal}
                onSubmit={submitCopy}
            />

            <ConfirmActionModal
                isOpen={seedConfirmOpen}
                title="สร้างแบบประเมินเริ่มต้น"
                message="ระบบจะสร้างแบบประเมิน 2 ด้าน รวม 10 ข้อ ตามแบบฟอร์มที่กำหนดไว้ ต้องการดำเนินการต่อหรือไม่?"
                confirmText="สร้างแบบประเมิน"
                confirmColor="emerald"
                processing={actionProcessing}
                onClose={() => !actionProcessing && setSeedConfirmOpen(false)}
                onConfirm={seedDefaultForm}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title={
                    deleteTarget?.type === "section"
                        ? "ยืนยันการลบหัวข้อ"
                        : "ยืนยันการลบรายการประเมิน"
                }
                message={`ต้องการลบ “${deleteTarget?.name || ""}” หรือไม่?`}
                processing={actionProcessing}
                onClose={() => !actionProcessing && setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

Forms.layout = (page) => (
    <AdminLayout title="นิเทศการสอน — แบบประเมิน">{page}</AdminLayout>
);
