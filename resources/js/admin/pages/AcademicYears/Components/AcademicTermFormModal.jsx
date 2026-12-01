import AdminFormModal from "@/admin/Components/AdminFormModal";
import SelectField from "./SelectField";
import DateField from "./DateField";

const TERM_WEEKS = 18;

function calculateTermEndDate(startDate) {
    if (!startDate) return "";

    const [year, month, day] = startDate.split("-").map(Number);
    const date = new Date(year, month - 1, day);

    date.setDate(date.getDate() + TERM_WEEKS * 7 - 1);

    const dayOfWeek = date.getDay();

    if (dayOfWeek === 6) {
        date.setDate(date.getDate() - 1);
    }

    if (dayOfWeek === 0) {
        date.setDate(date.getDate() - 2);
    }

    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");

    return `${yyyy}-${mm}-${dd}`;
}

export default function AcademicTermFormModal({
    form,
    selectedYear,
    editing,
    onClose,
    onSubmit,
}) {
    const formId = "academic-term-form";

    const handleStartDateChange = (e) => {
        const startDate = e.target.value;

        form.setData({
            ...form.data,
            start_date: startDate,
            end_date: calculateTermEndDate(startDate),
        });
    };

    return (
        <AdminFormModal
            isOpen={true}
            title={
                editing
                    ? `แก้ไขภาคเรียน ปีการศึกษา ${selectedYear?.name_th || "-"}`
                    : `เพิ่มภาคเรียน ปีการศึกษา ${selectedYear?.name_th || "-"}`
            }
            subtitle="จัดการภาคเรียน"
            onClose={onClose}
            maxWidth="max-w-3xl"
            footer={
                <div className="grid grid-cols-1 gap-2 md:flex md:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="
                            rounded-xl bg-slate-100 px-4 py-3
                            text-sm font-semibold text-slate-700
                            hover:bg-slate-200 md:py-2
                        "
                    >
                        ยกเลิก
                    </button>

                    <button
                        type="submit"
                        form={formId}
                        disabled={form.processing}
                        className="
                            rounded-xl bg-blue-600 px-4 py-3
                            text-sm font-semibold text-white
                            hover:bg-blue-700 disabled:opacity-50 md:py-2
                        "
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
                    <SelectField
                        label="ภาคเรียน"
                        value={form.data.term}
                        error={form.errors.term}
                        onChange={(e) => form.setData("term", e.target.value)}
                        required
                    >
                        <option value="1">ภาคเรียนที่ 1</option>
                        <option value="2">ภาคเรียนที่ 2</option>
                        <option value="3">ภาคฤดูร้อน</option>
                    </SelectField>

                    <div className="flex items-center gap-2 pt-1 md:pt-7">
                        <input
                            id="academic_term_is_active"
                            type="checkbox"
                            checked={Boolean(form.data.is_active)}
                            onChange={(e) =>
                                form.setData("is_active", e.target.checked)
                            }
                            className="
                                h-4 w-4 rounded border-slate-300
                                text-blue-600 focus:ring-blue-500
                            "
                        />

                        <label
                            htmlFor="academic_term_is_active"
                            className="text-sm font-medium text-slate-700"
                        >
                            เปิดใช้งาน
                        </label>
                    </div>

                    <DateField
                        label="วันเริ่มต้น"
                        value={form.data.start_date}
                        error={form.errors.start_date}
                        onChange={handleStartDateChange}
                    />

                    <DateField
                        label="วันสิ้นสุด"
                        value={form.data.end_date}
                        error={form.errors.end_date}
                        onChange={(e) =>
                            form.setData("end_date", e.target.value)
                        }
                    />

                    <div className="flex items-center gap-2 pt-1 md:pt-7">
                        <input
                            id="academic_term_is_current"
                            type="checkbox"
                            checked={Boolean(form.data.is_current)}
                            onChange={(e) =>
                                form.setData("is_current", e.target.checked)
                            }
                            className="
                                h-4 w-4 rounded border-slate-300
                                text-blue-600 focus:ring-blue-500
                            "
                        />

                        <label
                            htmlFor="academic_term_is_current"
                            className="text-sm font-medium text-slate-700"
                        >
                            ใช้งานเป็นภาคเรียนปัจจุบัน
                        </label>
                    </div>
                </div>

                <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700">
                    เมื่อเลือกวันเริ่มต้น ระบบจะคำนวณวันสิ้นสุดให้อัตโนมัติเป็นระยะเวลา 18 สัปดาห์
                    และถ้าวันสิ้นสุดตรงกับเสาร์หรืออาทิตย์ ระบบจะปรับย้อนกลับเป็นวันศุกร์
                </div>
            </form>
        </AdminFormModal>
    );
}