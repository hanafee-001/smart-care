import AdminFormModal from "@/admin/Components/AdminFormModal";
import SearchableSelect from "@/admin/Components/SearchableSelect";

export default function CopyFormModal({
    isOpen,
    form,
    sourceCycles,
    onClose,
    onSubmit,
}) {
    const formId = "copy-teaching-supervision-form";

    return (
        <AdminFormModal
            isOpen={isOpen}
            title="คัดลอกแบบประเมินจากรอบอื่น"
            subtitle="ระบบจะคัดลอกหัวข้อ รายการประเมิน น้ำหนัก และช่องข้อความเพิ่มเติม"
            onClose={onClose}
            maxWidth="max-w-2xl"
            footer={
                <div className="grid grid-cols-1 gap-2 sm:flex sm:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200 sm:py-2"
                    >
                        ยกเลิก
                    </button>
                    <button
                        type="submit"
                        form={formId}
                        disabled={form.processing}
                        className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:py-2"
                    >
                        {form.processing ? "กำลังคัดลอก..." : "คัดลอกแบบประเมิน"}
                    </button>
                </div>
            }
        >
            <form id={formId} onSubmit={onSubmit}>
                <SearchableSelect
                    label="รอบนิเทศต้นทาง"
                    value={form.data.source_cycle_id}
                    options={sourceCycles}
                    placeholder="-- เลือกรอบต้นทาง --"
                    searchPlaceholder="ค้นหารอบนิเทศ..."
                    getOptionLabel={(cycle) => cycle.label}
                    getOptionValue={(cycle) => cycle.id}
                    onChange={(value) => form.setData("source_cycle_id", value)}
                    error={form.errors.source_cycle_id}
                />
            </form>
        </AdminFormModal>
    );
}
