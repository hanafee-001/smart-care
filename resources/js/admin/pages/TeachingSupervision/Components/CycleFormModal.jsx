import AdminFormModal from "@/admin/Components/AdminFormModal";
import SearchableSelect from "@/admin/Components/SearchableSelect";

export default function CycleFormModal({
    isOpen,
    form,
    editing,
    academicTerms,
    cycleStatuses,
    onClose,
    onSubmit,
}) {
    const formId = "teaching-supervision-cycle-form";

    return (
        <AdminFormModal
            isOpen={isOpen}
            title={editing ? "แก้ไขรอบนิเทศ" : "เพิ่มรอบนิเทศ"}
            subtitle="กำหนดภาคเรียน ช่วงส่งข้อมูล ช่วงประเมิน และสถานะการดำเนินงาน"
            onClose={onClose}
            maxWidth="max-w-4xl"
            footer={
                <div className="grid grid-cols-1 gap-2 sm:flex sm:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={form.processing}
                        className="rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50 sm:py-2"
                    >
                        ยกเลิก
                    </button>

                    <button
                        type="submit"
                        form={formId}
                        disabled={form.processing}
                        className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50 sm:py-2"
                    >
                        {form.processing
                            ? "กำลังบันทึก..."
                            : editing
                              ? "บันทึกการแก้ไข"
                              : "บันทึกข้อมูล"}
                    </button>
                </div>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="space-y-5">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                        <SearchableSelect
                            label="ภาคเรียน *"
                            value={form.data.academic_term_id}
                            onChange={(value) =>
                                form.setData(
                                    "academic_term_id",
                                    value ? String(value) : ""
                                )
                            }
                            options={academicTerms}
                            placeholder="-- เลือกภาคเรียน --"
                            searchPlaceholder="ค้นหาภาคเรียน..."
                            error={form.errors.academic_term_id}
                            disabled={
                                Boolean(editing) &&
                                (Number(editing.sections_count || 0) > 0 ||
                                    Number(editing.teams_count || 0) > 0 ||
                                    Number(editing.assignments_count || 0) > 0)
                            }
                            getOptionLabel={(item) => item.label}
                            getOptionValue={(item) => item.id}
                        />

                        {editing &&
                            (Number(editing.sections_count || 0) > 0 ||
                                Number(editing.teams_count || 0) > 0 ||
                                Number(editing.assignments_count || 0) > 0) && (
                                <p className="mt-1 text-xs text-amber-600">
                                    ไม่สามารถเปลี่ยนภาคเรียนได้ เนื่องจากมีข้อมูลที่เกี่ยวข้องแล้ว
                                </p>
                            )}
                    </div>

                    <TextInput
                        label="ชื่อรอบนิเทศ"
                        value={form.data.name}
                        onChange={(event) =>
                            form.setData("name", event.target.value)
                        }
                        error={form.errors.name}
                        placeholder="เช่น รอบนิเทศการสอน ภาคเรียนที่ 1/2569"
                        required
                    />

                    <DateInput
                        label="วันเริ่มส่งข้อมูล"
                        value={form.data.submission_start_date}
                        onChange={(event) =>
                            form.setData(
                                "submission_start_date",
                                event.target.value
                            )
                        }
                        error={form.errors.submission_start_date}
                    />

                    <DateInput
                        label="วันสิ้นสุดการส่งข้อมูล"
                        value={form.data.submission_end_date}
                        onChange={(event) =>
                            form.setData(
                                "submission_end_date",
                                event.target.value
                            )
                        }
                        error={form.errors.submission_end_date}
                    />

                    <DateInput
                        label="วันเริ่มประเมิน"
                        value={form.data.evaluation_start_date}
                        onChange={(event) =>
                            form.setData(
                                "evaluation_start_date",
                                event.target.value
                            )
                        }
                        error={form.errors.evaluation_start_date}
                    />

                    <DateInput
                        label="วันสิ้นสุดการประเมิน"
                        value={form.data.evaluation_end_date}
                        onChange={(event) =>
                            form.setData(
                                "evaluation_end_date",
                                event.target.value
                            )
                        }
                        error={form.errors.evaluation_end_date}
                    />

                    <div className="md:col-span-2">
                        <label className="text-sm font-medium text-slate-700">
                            สถานะรอบนิเทศ
                            <span className="ml-1 text-red-500">*</span>
                        </label>
                        <select
                            value={form.data.status}
                            onChange={(event) =>
                                form.setData("status", event.target.value)
                            }
                            className={`mt-1 w-full rounded-xl border bg-white px-4 py-2 text-sm text-slate-700 outline-none transition ${
                                form.errors.status
                                    ? "border-red-300 focus:border-red-500"
                                    : "border-slate-200 focus:border-blue-500"
                            }`}
                        >
                            {cycleStatuses.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.label}
                                </option>
                            ))}
                        </select>

                        {form.errors.status && (
                            <p className="mt-1 text-xs text-red-600">
                                {form.errors.status}
                            </p>
                        )}
                    </div>
                </div>

                <div>
                    <label className="text-sm font-medium text-slate-700">
                        รายละเอียด
                    </label>
                    <textarea
                        rows={4}
                        value={form.data.description}
                        onChange={(event) =>
                            form.setData("description", event.target.value)
                        }
                        placeholder="รายละเอียดหรือหมายเหตุของรอบนิเทศ"
                        className={`mt-1 w-full rounded-xl border px-4 py-2 text-sm text-slate-700 outline-none transition ${
                            form.errors.description
                                ? "border-red-300 focus:border-red-500"
                                : "border-slate-200 focus:border-blue-500"
                        }`}
                    />

                    {form.errors.description && (
                        <p className="mt-1 text-xs text-red-600">
                            {form.errors.description}
                        </p>
                    )}
                </div>

                <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-700">
                    <p className="font-semibold">เงื่อนไขช่วงเวลา</p>
                    <p>
                        หากกำหนดวันเริ่มต้น ต้องกำหนดวันสิ้นสุดให้ครบ และวันเริ่มประเมินต้องไม่ก่อนวันสิ้นสุดการส่งข้อมูล
                    </p>
                </div>
            </form>
        </AdminFormModal>
    );
}

function TextInput({
    label,
    value,
    onChange,
    error,
    placeholder,
    required = false,
}) {
    return (
        <div>
            <label className="text-sm font-medium text-slate-700">
                {label}
                {required && <span className="ml-1 text-red-500">*</span>}
            </label>
            <input
                type="text"
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                className={`mt-1 w-full rounded-xl border px-4 py-2 text-sm text-slate-700 outline-none transition ${
                    error
                        ? "border-red-300 focus:border-red-500"
                        : "border-slate-200 focus:border-blue-500"
                }`}
            />
            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
    );
}

function DateInput({ label, value, onChange, error }) {
    return (
        <div>
            <label className="text-sm font-medium text-slate-700">
                {label}
            </label>
            <input
                type="date"
                value={value || ""}
                onChange={onChange}
                className={`mt-1 w-full rounded-xl border px-4 py-2 text-sm text-slate-700 outline-none transition ${
                    error
                        ? "border-red-300 focus:border-red-500"
                        : "border-slate-200 focus:border-blue-500"
                }`}
            />
            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
    );
}
