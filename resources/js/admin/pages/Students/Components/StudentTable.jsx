import { useState } from "react";
import { formatThaiDate } from "@/utils/dateFormat";
import AdminFormModal from "@/admin/Components/AdminFormModal";
import AdminPagination from "@/admin/Components/AdminPagination";
import {
    Eye as IconView,
    Edit as IconEdit,
    Trash2 as IconTrash2,
    Phone as IconPhone,
    Mail as IconMail,
    Users as IconUsers,
} from "lucide-react";

import {
    viewButtonClass,
    editButtonClass,
    deleteButtonClass,
} from "@/admin/utils/actionButtonClasses";

export default function StudentTable({ students, onEdit, onDelete }) {
    const [previewImage, setPreviewImage] = useState(null);
    const [detailStudent, setDetailStudent] = useState(null);

    const studentItems = students?.data || [];

    return (
        <div className="mt-5">
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="border-b bg-slate-50 text-slate-600">
                            <th className="px-4 py-3">รูป</th>
                            <th className="px-4 py-3">รหัสนักเรียน</th>
                            <th className="px-4 py-3">ชื่อ-สกุล</th>
                            <th className="px-4 py-3">กลุ่มเรียน</th>
                            <th className="px-4 py-3">ติดต่อ</th>
                            <th className="px-4 py-3">สถานะ</th>
                            <th className="px-4 py-3 text-right">จัดการ</th>
                        </tr>
                    </thead>

                    <tbody>
                        {studentItems.length > 0 ? (
                            studentItems.map((student) => (
                                <tr
                                    key={student.id}
                                    className="border-b hover:bg-slate-50"
                                >
                                    <td className="px-4 py-3">
                                        <StudentAvatar
                                            student={student}
                                            onPreview={setPreviewImage}
                                        />
                                    </td>

                                    <td className="px-4 py-3 font-medium text-slate-800">
                                        {student.student_code || "-"}
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="font-semibold text-slate-800">
                                            {student.full_name || "-"}
                                        </div>
                                        <div className="text-xs text-slate-400">
                                            {student.email || "-"}
                                        </div>
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="text-slate-700">
                                            {student.student_group?.name_th || "-"}
                                        </div>
                                        <div className="text-xs text-slate-400">
                                            {student.student_group?.program?.short_name_th ||
                                                student.student_group?.program?.name_th ||
                                                "-"}
                                        </div>
                                    </td>

                                    <td className="px-4 py-3">
                                        {student.phone || "-"}
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="flex flex-col items-start gap-1">
                                            <StatusBadge
                                                status={student.status}
                                                label={student.status_label}
                                            />
                                            <ActiveBadge
                                                isActive={student.is_active}
                                            />
                                        </div>
                                    </td>

                                    <td className="px-4 py-3 text-right">
                                        <div className="flex justify-end gap-1">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDetailStudent(student)
                                                }
                                                className={viewButtonClass}
                                            >
                                                <IconView size={14} />
                                                ดู
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => onEdit(student)}
                                                className={editButtonClass}
                                            >
                                                <IconEdit size={14} />
                                                แก้ไข
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => onDelete(student)}
                                                className={deleteButtonClass}
                                            >
                                                <IconTrash2 size={14} />
                                                ลบ
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td
                                    colSpan="7"
                                    className="px-4 py-8 text-center text-slate-500"
                                >
                                    ไม่พบข้อมูลนักเรียน
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="space-y-3 md:hidden">
                {studentItems.length > 0 ? (
                    studentItems.map((student) => (
                        <article
                            key={student.id}
                            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                        >
                            <div className="flex gap-3">
                                <StudentAvatar
                                    student={student}
                                    onPreview={setPreviewImage}
                                    size="lg"
                                />

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="truncate text-base font-bold text-slate-800">
                                                {student.full_name || "-"}
                                            </h3>
                                            <p className="mt-0.5 text-xs font-semibold text-slate-500">
                                                รหัส{" "}
                                                {student.student_code || "-"}
                                            </p>
                                        </div>

                                        <div className="shrink-0">
                                            <StatusBadge
                                                status={student.status}
                                                label={student.status_label}
                                            />
                                        </div>
                                    </div>

                                    <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                                        <IconUsers
                                            size={14}
                                            className="mt-0.5 shrink-0"
                                        />
                                        <span className="line-clamp-2">
                                            {student.student_group?.name_th ||
                                                "ไม่ระบุกลุ่มเรียน"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                <InfoLine
                                    icon={<IconPhone size={14} />}
                                    label="โทร"
                                    value={student.phone}
                                />
                                <InfoLine
                                    icon={<IconMail size={14} />}
                                    label="อีเมล"
                                    value={student.email}
                                />
                                <InfoLine
                                    label="สาขา"
                                    value={
                                        student.student_group?.program
                                            ?.short_name_th ||
                                        student.student_group?.program?.name_th
                                    }
                                />

                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-slate-500">
                                        การใช้งาน
                                    </span>
                                    <ActiveBadge isActive={student.is_active} />
                                </div>
                            </div>

                            <div className="mt-3 grid grid-cols-3 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setDetailStudent(student)}
                                    className={`${viewButtonClass} justify-center`}
                                >
                                    <IconView size={14} />
                                    ดู
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onEdit(student)}
                                    className={`${editButtonClass} justify-center`}
                                >
                                    <IconEdit size={14} />
                                    แก้ไข
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onDelete(student)}
                                    className={`${deleteButtonClass} justify-center`}
                                >
                                    <IconTrash2 size={14} />
                                    ลบ
                                </button>
                            </div>
                        </article>
                    ))
                ) : (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                        ไม่พบข้อมูลนักเรียน
                    </div>
                )}
            </div>

            <AdminPagination links={students?.links} />

            {previewImage && (
                <ImagePreviewModal
                    student={previewImage}
                    onClose={() => setPreviewImage(null)}
                />
            )}

            {detailStudent && (
                <StudentDetailModal
                    student={detailStudent}
                    onClose={() => setDetailStudent(null)}
                />
            )}
        </div>
    );
}

function StudentAvatar({ student, onPreview, size = "md" }) {
    const sizeClass = size === "lg" ? "h-16 w-16" : "h-12 w-12";

    if (!student.photo_url) {
        return (
            <div
                className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-semibold text-slate-400`}
            >
                N/A
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={() => onPreview(student)}
            className="shrink-0 transition hover:scale-105"
        >
            <img
                src={student.photo_url}
                alt={student.full_name || "student"}
                className={`${sizeClass} rounded-xl object-cover ring-1 ring-slate-200`}
            />
        </button>
    );
}

function InfoLine({ icon = null, label, value }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <div className="flex shrink-0 items-center gap-1.5 font-semibold text-slate-500">
                {icon}
                <span>{label}</span>
            </div>
            <div className="min-w-0 truncate text-right text-slate-700">
                {value || "-"}
            </div>
        </div>
    );
}

function StatusBadge({ status, label }) {
    const classes = {
        studying: "bg-green-100 text-green-700",
        graduated: "bg-blue-100 text-blue-700",
        resigned: "bg-red-100 text-red-700",
        inactive: "bg-slate-100 text-slate-500",
    };

    return (
        <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                classes[status] || "bg-slate-100 text-slate-500"
            }`}
        >
            {label || "ไม่ระบุ"}
        </span>
    );
}

function ActiveBadge({ isActive }) {
    return (
        <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                isActive
                    ? "bg-green-100 text-green-700"
                    : "bg-slate-100 text-slate-500"
            }`}
        >
            {isActive ? "ใช้งาน" : "ปิดใช้งาน"}
        </span>
    );
}

function ImagePreviewModal({ student, onClose }) {
    return (
        <AdminFormModal
            isOpen={!!student}
            title={student.full_name || "รูปนักเรียน"}
            subtitle={student.student_code || null}
            onClose={onClose}
            maxWidth="max-w-xl"
        >
            <div className="flex justify-center">
                {student.photo_url ? (
                    <img
                        src={student.photo_url}
                        alt={student.full_name || "student"}
                        className="max-h-[65dvh] w-full rounded-2xl object-contain"
                    />
                ) : (
                    <div className="flex h-64 w-full items-center justify-center rounded-2xl bg-slate-100 text-sm font-semibold text-slate-400">
                        ไม่มีรูป
                    </div>
                )}
            </div>
        </AdminFormModal>
    );
}

function StudentDetailModal({ student, onClose }) {
    return (
        <AdminFormModal
            isOpen={!!student}
            title="ข้อมูลนักเรียน"
            subtitle={student.full_name || "-"}
            onClose={onClose}
            maxWidth="max-w-3xl"
        >
            <div className="grid gap-6 md:grid-cols-[160px_1fr]">
                <div className="flex justify-center">
                    {student.photo_url ? (
                        <img
                            src={student.photo_url}
                            alt={student.full_name || "student"}
                            className="h-36 w-36 rounded-2xl object-cover ring-1 ring-slate-200"
                        />
                    ) : (
                        <div className="flex h-36 w-36 items-center justify-center rounded-2xl bg-slate-100 text-sm font-semibold text-slate-400">
                            ไม่มีรูป
                        </div>
                    )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                        <DetailItem
                            label="กลุ่มเรียน"
                            value={student.student_group?.name_th}
                        />
                    </div>

                    <DetailItem
                        label="รหัสนักเรียน"
                        value={student.student_code}
                    />
                    <DetailItem
                        label="เลขบัตรประชาชน"
                        value={student.citizen_id}
                    />
                    <DetailItem label="เพศ" value={student.gender_label} />
                    <DetailItem label="คำนำหน้า" value={student.prefix} />
                    <DetailItem label="ชื่อ - สกุล" value={student.full_name} />
                    <DetailItem
                        label="วันเกิด"
                        value={formatThaiDate(student.birth_date)}
                    />
                    <DetailItem label="เบอร์โทร" value={student.phone} />
                    <DetailItem label="อีเมล" value={student.email} />
                    <DetailItem label="สถานะ" value={student.status_label} />
                    <DetailItem
                        label="การใช้งาน"
                        value={student.is_active ? "ใช้งาน" : "ปิดใช้งาน"}
                    />

                    <div className="md:col-span-2">
                        <DetailItem label="ที่อยู่" value={student.address} />
                    </div>

                    <div className="md:col-span-2">
                        <DetailItem
                            label="หมายเหตุ"
                            value={student.description}
                        />
                    </div>
                </div>
            </div>
        </AdminFormModal>
    );
}

function DetailItem({ label, value }) {
    return (
        <div>
            <div className="text-xs font-semibold text-slate-500">
                {label}
            </div>
            <div className="mt-1 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-800">
                {value || "-"}
            </div>
        </div>
    );
}