import { createPortal } from "react-dom";
import { X as CloseIcon } from "lucide-react";

export default function StudentDetailModal({ student, onClose }) {
    if (!student) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/40 px-4 py-4"
            onClick={onClose}
        >
            <div
                className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="shrink-0 border-b border-violet-100 px-5 py-4">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-black text-slate-800">
                                ข้อมูลนักเรียน
                            </h2>

                            <p className="mt-1 text-sm font-medium text-slate-500">
                                {student.full_name || "-"}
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

                <div className="min-h-0 flex-1 overflow-y-auto p-5">
                    <div className="grid gap-6 md:grid-cols-[170px_1fr]">
                        <div className="flex justify-center">
                            {student.photo_url ? (
                                <img
                                    src={student.photo_url}
                                    alt={student.full_name || "student"}
                                    className="h-36 w-36 rounded-[1.5rem] object-cover ring-1 ring-violet-100"
                                />
                            ) : (
                                <div className="flex h-36 w-36 items-center justify-center rounded-[1.5rem] bg-violet-50 text-sm font-bold text-slate-400 ring-1 ring-violet-100">
                                    ไม่มีรูป
                                </div>
                            )}
                        </div>

                        <div className="space-y-4">
                            <div className="rounded-[1.5rem] bg-violet-50/80 p-4">
                                <div className="text-lg font-black text-slate-800">
                                    {student.full_name ||
                                        `${student.prefix || ""}${student.first_name || ""} ${
                                            student.last_name || ""
                                        }`}
                                </div>

                                <div className="mt-1 text-sm font-bold text-violet-600">
                                    รหัสนักเรียน: {student.student_code || "-"}
                                </div>

                                <div className="mt-1 text-xs font-medium text-slate-500">
                                    {student.student_group?.name_th ||
                                        student.student_group?.short_name_th ||
                                        "-"}
                                </div>
                            </div>

                            <div className="grid gap-3 md:grid-cols-2">
                                <DetailItem
                                    label="กลุ่มเรียน"
                                    value={
                                        student.student_group?.name_th ||
                                        student.student_group?.short_name_th
                                    }
                                    className="md:col-span-2"
                                />

                                <DetailItem
                                    label="รหัสนักเรียน"
                                    value={student.student_code}
                                />

                                <DetailItem
                                    label="เลขบัตรประชาชน"
                                    value={student.citizen_id}
                                />

                                <DetailItem
                                    label="เพศ"
                                    value={
                                        student.gender_label ||
                                        genderLabel(student.gender)
                                    }
                                />

                                <DetailItem
                                    label="คำนำหน้า"
                                    value={student.prefix}
                                />

                                <DetailItem
                                    label="ชื่อ"
                                    value={student.first_name}
                                />

                                <DetailItem
                                    label="นามสกุล"
                                    value={student.last_name}
                                />

                                <DetailItem
                                    label="วันเกิด"
                                    value={formatThaiDate(student.birth_date)}
                                />

                                <DetailItem
                                    label="เบอร์โทรศัพท์"
                                    value={student.phone}
                                />

                                <DetailItem
                                    label="อีเมล"
                                    value={student.email}
                                />

                                <DetailItem
                                    label="สถานะ"
                                    value={
                                        student.status_label ||
                                        statusLabel(student.status)
                                    }
                                />

                                <DetailItem
                                    label="การใช้งาน"
                                    value={student.is_active ? "ใช้งาน" : "ปิดใช้งาน"}
                                />

                                <DetailItem
                                    label="ที่อยู่"
                                    value={student.address}
                                    className="md:col-span-2"
                                />

                                <DetailItem
                                    label="รายละเอียด"
                                    value={student.description}
                                    className="md:col-span-2"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}

function DetailItem({ label, value, className = "" }) {
    return (
        <div
            className={[
                "rounded-2xl border border-violet-100 bg-white p-4",
                className,
            ].join(" ")}
        >
            <div className="text-xs font-black text-slate-400">
                {label}
            </div>

            <div className="mt-1 whitespace-pre-line text-sm font-bold text-slate-700">
                {value || "-"}
            </div>
        </div>
    );
}

function genderLabel(gender) {
    if (gender === "male") return "ชาย";
    if (gender === "female") return "หญิง";
    if (gender === "other") return "อื่น ๆ";

    return "-";
}

function statusLabel(status) {
    if (status === "studying") return "กำลังเรียน";
    if (status === "graduated") return "สำเร็จการศึกษา";
    if (status === "resigned") return "ลาออก";
    if (status === "inactive") return "ปิดใช้งาน";

    return "-";
}

function formatThaiDate(dateValue) {
    if (!dateValue) return "-";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "-";
    }

    return date.toLocaleDateString("th-TH", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}