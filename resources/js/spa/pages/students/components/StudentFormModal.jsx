import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import { X as CloseIcon } from "lucide-react";

const formDefaults = {
    student_group_id: "",
    photo: null,
    citizen_id: "",
    student_code: "",
    gender: "",
    prefix: "",
    first_name: "",
    last_name: "",
    birth_date: "",
    phone: "",
    email: "",
    address: "",
    description: "",
    status: "studying",
    is_active: true,
};

export default function StudentFormModal({
    isOpen,
    student,
    studentGroupId,
    selectedGroup,
    onClose,
    onSaved,
}) {
    const [form, setForm] = useState(formDefaults);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    const isEdit = !!student;

    useEffect(() => {
        if (!isOpen) return;

        if (student) {
            setForm({
                student_group_id: student.student_group_id || studentGroupId || "",
                photo: null,
                citizen_id: student.citizen_id || "",
                student_code: student.student_code || "",
                gender: student.gender || "",
                prefix: student.prefix || "",
                first_name: student.first_name || "",
                last_name: student.last_name || "",
                birth_date: normalizeDate(student.birth_date),
                phone: student.phone || "",
                email: student.email || "",
                address: student.address || "",
                description: student.description || "",
                status: student.status || "studying",
                is_active: Boolean(student.is_active ?? true),
            });
        } else {
            setForm({
                ...formDefaults,
                student_group_id: studentGroupId || "",
            });
        }

        setErrors({});
        setSaving(false);
    }, [isOpen, student, studentGroupId]);

    function setField(field, value) {
        setForm((prev) => ({
            ...prev,
            [field]: value,
        }));
    }

    async function submitForm(event, saveAndContinue = false) {
        event.preventDefault();

        setSaving(true);
        setErrors({});

        const payload = new FormData();

        Object.entries(form).forEach(([key, value]) => {
            if (value !== null && value !== undefined) {
                payload.append(
                    key,
                    typeof value === "boolean" ? (value ? "1" : "0") : value
                );
            }
        });

        if (isEdit) {
            payload.append("_method", "PUT");
        }

        try {
            if (isEdit) {
                await axios.post(
                    route("teacher.students.update", student.id),
                    payload,
                    {
                        headers: {
                            "Content-Type": "multipart/form-data",
                        },
                    }
                );
            } else {
                await axios.post(route("teacher.students.store"), payload, {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                });
            }

            if (saveAndContinue && !isEdit) {
                onSaved?.(true);

                setForm({
                    ...formDefaults,
                    student_group_id: studentGroupId || "",
                });

                setErrors({});
            } else {
                onSaved?.(false);
            }
        } catch (error) {
            if (error.response?.status === 422) {
                setErrors(error.response.data.errors || {});
            } else {
                setErrors({
                    general: ["บันทึกข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"],
                });
            }
        } finally {
            setSaving(false);
        }
    }

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/40 px-4 py-4">
            <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl">
                <div className="shrink-0 border-b border-violet-100 px-5 py-4">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-black text-slate-800">
                                {isEdit ? "แก้ไขข้อมูลนักเรียน" : "เพิ่มนักเรียน"}
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                {isEdit
                                    ? "แก้ไขข้อมูลพื้นฐานของนักเรียน"
                                    : "สามารถบันทึกแล้วเพิ่มรายชื่อต่อในกลุ่มเรียนเดิมได้"}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-2xl p-2 text-slate-500 hover:bg-slate-100"
                        >
                            <CloseIcon size={22} />
                        </button>
                    </div>
                </div>

                <form
                    onSubmit={(event) => submitForm(event, false)}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="min-h-0 flex-1 overflow-y-auto p-5">
                        {errors.general && (
                            <div className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                                {errors.general[0]}
                            </div>
                        )}

                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="rounded-2xl border border-violet-100 bg-violet-50/70 px-4 py-3 md:col-span-2">
                                <div className="text-xs font-bold uppercase tracking-wide text-violet-500">
                                    กลุ่มเรียนที่กำลังจัดการ
                                </div>

                                <div className="mt-1 text-sm font-black text-slate-800">
                                    {selectedGroup?.name_th ||
                                        selectedGroup?.short_name_th ||
                                        selectedGroup?.group_code ||
                                        "-"}
                                </div>

                                {errors.student_group_id && (
                                    <p className="mt-1 text-xs font-bold text-red-600">
                                        {errors.student_group_id[0]}
                                    </p>
                                )}
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-bold text-slate-700">
                                    รูปนักเรียน
                                </label>

                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(event) =>
                                        setField("photo", event.target.files?.[0] || null)
                                    }
                                    className="mt-1 w-full rounded-2xl border border-violet-100 bg-white px-3 py-2.5 text-sm text-slate-700"
                                />

                                {errors.photo && (
                                    <p className="mt-1 text-xs font-bold text-red-600">
                                        {errors.photo[0]}
                                    </p>
                                )}

                                {isEdit && student?.photo_url && (
                                    <img
                                        src={student.photo_url}
                                        alt={student.full_name || "student"}
                                        className="mt-3 h-24 w-24 rounded-2xl object-cover ring-1 ring-violet-100"
                                    />
                                )}
                            </div>

                            <InputField
                                label="เลขบัตรประชาชน"
                                value={form.citizen_id}
                                error={errors.citizen_id}
                                maxLength={13}
                                onChange={(value) => setField("citizen_id", value)}
                            />

                            <InputField
                                label="รหัสนักเรียน"
                                required
                                value={form.student_code}
                                error={errors.student_code}
                                placeholder="เช่น 67309010001"
                                onChange={(value) => setField("student_code", value)}
                            />

                            <SelectField
                                label="เพศ"
                                value={form.gender}
                                error={errors.gender}
                                onChange={(value) => setField("gender", value)}
                                options={[
                                    { value: "", label: "ไม่ระบุ" },
                                    { value: "male", label: "ชาย" },
                                    { value: "female", label: "หญิง" },
                                    { value: "other", label: "อื่น ๆ" },
                                ]}
                            />

                            <SelectField
                                label="คำนำหน้า"
                                required
                                value={form.prefix}
                                error={errors.prefix}
                                onChange={(value) => setField("prefix", value)}
                                options={[
                                    { value: "", label: "-- เลือกคำนำหน้า --" },
                                    { value: "นาย", label: "นาย" },
                                    { value: "นางสาว", label: "นางสาว" },
                                    { value: "นาง", label: "นาง" },
                                    { value: "เด็กชาย", label: "เด็กชาย" },
                                    { value: "เด็กหญิง", label: "เด็กหญิง" },
                                ]}
                            />

                            <InputField
                                label="ชื่อ"
                                required
                                value={form.first_name}
                                error={errors.first_name}
                                onChange={(value) => setField("first_name", value)}
                            />

                            <InputField
                                label="นามสกุล"
                                required
                                value={form.last_name}
                                error={errors.last_name}
                                onChange={(value) => setField("last_name", value)}
                            />

                            <InputField
                                label="วันเกิด"
                                type="date"
                                value={form.birth_date}
                                error={errors.birth_date}
                                onChange={(value) => setField("birth_date", value)}
                            />

                            <InputField
                                label="เบอร์โทรศัพท์"
                                value={form.phone}
                                error={errors.phone}
                                placeholder="เช่น 0812345678"
                                onChange={(value) => setField("phone", value)}
                            />

                            <InputField
                                label="อีเมล"
                                type="email"
                                value={form.email}
                                error={errors.email}
                                placeholder="student@example.com"
                                onChange={(value) => setField("email", value)}
                            />

                            <SelectField
                                label="สถานะ"
                                required
                                value={form.status}
                                error={errors.status}
                                onChange={(value) => setField("status", value)}
                                options={[
                                    { value: "studying", label: "กำลังเรียน" },
                                    { value: "graduated", label: "สำเร็จการศึกษา" },
                                    { value: "resigned", label: "ลาออก" },
                                    { value: "inactive", label: "ปิดใช้งาน" },
                                ]}
                            />

                            <div className="flex items-center gap-2 pt-7">
                                <input
                                    id="student-is-active"
                                    type="checkbox"
                                    checked={form.is_active}
                                    onChange={(event) =>
                                        setField("is_active", event.target.checked)
                                    }
                                    className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                                />

                                <label
                                    htmlFor="student-is-active"
                                    className="text-sm font-bold text-slate-700"
                                >
                                    เปิดใช้งาน
                                </label>
                            </div>

                            <TextareaField
                                label="ที่อยู่"
                                value={form.address}
                                error={errors.address}
                                onChange={(value) => setField("address", value)}
                                className="md:col-span-2"
                            />

                            <TextareaField
                                label="รายละเอียด"
                                value={form.description}
                                error={errors.description}
                                onChange={(value) => setField("description", value)}
                                className="md:col-span-2"
                            />
                        </div>
                    </div>

                    <div className="shrink-0 border-t border-violet-100 bg-white px-5 py-4">
                        <div className="flex flex-col justify-end gap-2 md:flex-row">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={saving}
                                className="rounded-2xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-60"
                            >
                                ยกเลิก
                            </button>

                            {!isEdit && (
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={(event) => submitForm(event, true)}
                                    className="rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-60"
                                >
                                    {saving ? "กำลังบันทึก..." : "บันทึกและเพิ่มต่อ"}
                                </button>
                            )}

                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                            >
                                {saving
                                    ? "กำลังบันทึก..."
                                    : isEdit
                                      ? "บันทึกการแก้ไข"
                                      : "บันทึกข้อมูล"}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}

function normalizeDate(value) {
    if (!value) return "";
    if (typeof value === "string") return value.substring(0, 10);

    return "";
}

function InputField({
    label,
    value,
    onChange,
    error,
    type = "text",
    required = false,
    placeholder = "",
    maxLength,
}) {
    return (
        <label className="block">
            <span className="text-sm font-bold text-slate-700">
                {label} {required && <span className="text-red-500">*</span>}
            </span>

            <input
                type={type}
                value={value}
                maxLength={maxLength}
                placeholder={placeholder}
                onChange={(event) => onChange(event.target.value)}
                className={[
                    "mt-1 w-full rounded-2xl border bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:ring-4",
                    error
                        ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                        : "border-violet-100 focus:border-violet-400 focus:ring-violet-100",
                ].join(" ")}
            />

            {error && (
                <p className="mt-1 text-xs font-bold text-red-600">
                    {error[0]}
                </p>
            )}
        </label>
    );
}

function SelectField({
    label,
    value,
    onChange,
    error,
    options,
    required = false,
    className = "",
}) {
    return (
        <label className={["block", className].join(" ")}>
            <span className="text-sm font-bold text-slate-700">
                {label} {required && <span className="text-red-500">*</span>}
            </span>

            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className={[
                    "mt-1 w-full rounded-2xl border bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:ring-4",
                    error
                        ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                        : "border-violet-100 focus:border-violet-400 focus:ring-violet-100",
                ].join(" ")}
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>

            {error && (
                <p className="mt-1 text-xs font-bold text-red-600">
                    {error[0]}
                </p>
            )}
        </label>
    );
}

function TextareaField({
    label,
    value,
    onChange,
    error,
    className = "",
}) {
    return (
        <label className={["block", className].join(" ")}>
            <span className="text-sm font-bold text-slate-700">
                {label}
            </span>

            <textarea
                value={value}
                rows={3}
                onChange={(event) => onChange(event.target.value)}
                className={[
                    "mt-1 w-full rounded-2xl border bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:ring-4",
                    error
                        ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                        : "border-violet-100 focus:border-violet-400 focus:ring-violet-100",
                ].join(" ")}
            />

            {error && (
                <p className="mt-1 text-xs font-bold text-red-600">
                    {error[0]}
                </p>
            )}
        </label>
    );
}