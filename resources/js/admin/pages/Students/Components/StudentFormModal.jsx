import AdminFormModal from "@/admin/Components/AdminFormModal";
import InputField from "./InputField";
import SelectField from "./SelectField";
import GuardianSelector from "./GuardianSelector";

export default function StudentFormModal({
    show,
    editing,
    data,
    setData,
    errors,
    processing,
    onClose,
    onSubmit,
    groups,
    guardians = [],
    namePrefixes = [],
    setSubmitMode,
}) {
    if (!show) return null;

    const formId = "student-form-modal";

    return (
        <AdminFormModal
            isOpen={show}
            title={editing ? "แก้ไขข้อมูลนักเรียน" : "เพิ่มนักเรียน"}
            subtitle={
                !editing
                    ? "สามารถบันทึกแล้วเพิ่มรายชื่อต่อในกลุ่มเรียนเดิมได้"
                    : null
            }
            onClose={onClose}
            maxWidth="max-w-4xl"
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

                    {!editing && (
                        <button
                            form={formId}
                            type="submit"
                            disabled={processing}
                            onClick={() => setSubmitMode("continue")}
                            className="
                                rounded-xl bg-green-600 px-4 py-3
                                text-sm font-semibold text-white
                                hover:bg-green-700 disabled:opacity-50 md:py-2
                            "
                        >
                            บันทึกและเพิ่มต่อ
                        </button>
                    )}

                    <button
                        form={formId}
                        type="submit"
                        disabled={processing}
                        onClick={() => setSubmitMode("save")}
                        className="
                            rounded-xl bg-blue-600 px-4 py-3
                            text-sm font-semibold text-white
                            hover:bg-blue-700 disabled:opacity-50 md:py-2
                        "
                    >
                        {editing ? "บันทึกการแก้ไข" : "บันทึกข้อมูล"}
                    </button>
                </div>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                        <SelectField
                            label="กลุ่มเรียน"
                            value={data.student_group_id}
                            error={errors.student_group_id}
                            onChange={(e) =>
                                setData("student_group_id", e.target.value)
                            }
                            required
                        >
                            <option value="">-- เลือกกลุ่มเรียน --</option>
                            {groups.map((group) => (
                                <option key={group.id} value={group.id}>
                                    {group.name_th}
                                </option>
                            ))}
                        </SelectField>
                    </div>

                    <div className="md:col-span-2">
                        <label className="mb-1 block text-sm font-medium text-slate-700">
                            รูปนักเรียน
                        </label>

                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => setData("photo", e.target.files[0])}
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />

                        {errors.photo && (
                            <div className="mt-1 text-xs text-red-500">
                                {errors.photo}
                            </div>
                        )}

                        {editing?.photo_url && (
                            <div className="mt-3">
                                <img
                                    src={editing.photo_url}
                                    alt={editing.full_name}
                                    className="h-24 w-24 rounded-xl object-cover ring-1 ring-slate-200"
                                />
                            </div>
                        )}
                    </div>

                    <InputField
                        label="เลขบัตรประชาชน"
                        value={data.citizen_id}
                        onChange={(e) => setData("citizen_id", e.target.value)}
                        error={errors.citizen_id}
                    />

                    <InputField
                        label="รหัสนักเรียน"
                        value={data.student_code}
                        error={errors.student_code}
                        onChange={(e) => setData("student_code", e.target.value)}
                        placeholder="เช่น 67309010001"
                        required
                    />

                    <SelectField
                        label="เพศ"
                        value={data.gender}
                        onChange={(e) => setData("gender", e.target.value)}
                        error={errors.gender}
                    >
                        <option value="">ไม่ระบุ</option>
                        <option value="male">ชาย</option>
                        <option value="female">หญิง</option>
                        <option value="other">อื่น ๆ</option>
                    </SelectField>

                    <SelectField
                        label="คำนำหน้า"
                        value={data.prefix}
                        error={errors.prefix}
                        onChange={(e) => setData("prefix", e.target.value)}
                    >
                        <option value="">-- เลือกคำนำหน้า --</option>
                        <option value="นาย">นาย</option>
                        <option value="นางสาว">นางสาว</option>
                        <option value="นาง">นาง</option>
                        <option value="เด็กชาย">เด็กชาย</option>
                        <option value="เด็กหญิง">เด็กหญิง</option>
                    </SelectField>

                    <InputField
                        label="ชื่อ"
                        value={data.first_name}
                        error={errors.first_name}
                        onChange={(e) => setData("first_name", e.target.value)}
                        required
                    />

                    <InputField
                        label="นามสกุล"
                        value={data.last_name}
                        error={errors.last_name}
                        onChange={(e) => setData("last_name", e.target.value)}
                        required
                    />

                    <InputField
                        label="วันเกิด"
                        type="date"
                        value={data.birth_date}
                        onChange={(e) => setData("birth_date", e.target.value)}
                        error={errors.birth_date}
                    />

                    <InputField
                        label="เบอร์โทรศัพท์"
                        value={data.phone}
                        error={errors.phone}
                        onChange={(e) => setData("phone", e.target.value)}
                        placeholder="เช่น 0812345678"
                    />

                    <InputField
                        type="email"
                        label="อีเมล"
                        value={data.email}
                        error={errors.email}
                        onChange={(e) => setData("email", e.target.value)}
                        placeholder="student@example.com"
                    />

                    <div className="md:col-span-2">
                        <label className="mb-1 block text-sm font-medium text-slate-700">
                            ที่อยู่
                        </label>

                        <textarea
                            value={data.address}
                            onChange={(e) => setData("address", e.target.value)}
                            rows="3"
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />

                        {errors.address && (
                            <div className="mt-1 text-xs text-red-500">
                                {errors.address}
                            </div>
                        )}
                    </div>

                    <div className="md:col-span-2">
                        <label className="text-sm font-medium text-slate-700">
                            รายละเอียด
                        </label>

                        <textarea
                            value={data.description}
                            onChange={(e) =>
                                setData("description", e.target.value)
                            }
                            rows="3"
                            className={`mt-1 w-full rounded-xl border px-4 py-2 text-sm outline-none transition ${
                                errors.description
                                    ? "border-red-300 focus:border-red-500"
                                    : "border-slate-200 focus:border-blue-500"
                            }`}
                        />

                        {errors.description && (
                            <p className="mt-1 text-xs text-red-600">
                                {errors.description}
                            </p>
                        )}
                    </div>

                    <SelectField
                        label="สถานะ"
                        value={data.status}
                        error={errors.status}
                        onChange={(e) => setData("status", e.target.value)}
                        required
                    >
                        <option value="studying">กำลังเรียน</option>
                        <option value="graduated">สำเร็จการศึกษา</option>
                        <option value="resigned">ลาออก</option>
                        <option value="inactive">ปิดใช้งาน</option>
                    </SelectField>

                    <div className="flex items-center gap-2 pt-6">
                        <input
                            id="is_active"
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) =>
                                setData("is_active", e.target.checked)
                            }
                            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />

                        <label
                            htmlFor="is_active"
                            className="text-sm text-slate-700"
                        >
                            เปิดใช้งาน
                        </label>
                    </div>
                </div>

                <GuardianSelector
                    guardians={guardians}
                    namePrefixes={namePrefixes}
                    data={data}
                    setData={setData}
                    errors={errors}
                />
            </form>
        </AdminFormModal>
    );
}