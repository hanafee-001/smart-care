import { useState } from "react";
import { Eye as ViewIcon, Pencil as EditIcon, Image as ImageIcon, Users as GuardianIcon, X as CloseIcon } from "lucide-react";

import EmptyState from "../../../components/user/EmptyState";
import LoadingState from "../../../components/user/LoadingState";

export default function StudentTable({
    students = [],
    loading = false,
    onView,
    onGuardians,
    onEdit,
}) {
    const [previewImage, setPreviewImage] = useState(null);

    if (loading) {
        return <LoadingState rows={5} />;
    }

    if (students.length === 0) {
        return (
            <EmptyState
                title="ยังไม่มีข้อมูลนักเรียน"
                description="เพิ่มนักเรียนหรือ Import Excel เพื่อเริ่มต้นจัดการข้อมูล"
            />
        );
    }

    return (
        <>
            <div className="space-y-3 md:hidden">
                {students.map((student) => (
                    <StudentMobileCard
                        key={student.id}
                        student={student}
                        onView={onView}
                        onGuardians={onGuardians}
                        onEdit={onEdit}
                        onPreviewImage={setPreviewImage}
                    />
                ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="border-b bg-violet-50/80 text-left text-sm text-slate-600">
                            <th className="px-3 py-3">รูป</th>
                            <th className="px-3 py-3">รหัสนักศึกษา</th>
                            <th className="px-3 py-3">ชื่อ-สกุล</th>
                            <th className="px-3 py-3">เพศ</th>
                            <th className="px-3 py-3">เบอร์โทร</th>
                            <th className="px-3 py-3">สถานะ</th>
                            <th className="px-3 py-3 text-right">จัดการ</th>
                        </tr>
                    </thead>

                    <tbody>
                        {students.map((student) => (
                            <tr
                                key={student.id}
                                className="border-b text-sm hover:bg-violet-50/60"
                            >
                                <td className="px-3 py-3">
                                    <StudentPhoto
                                        student={student}
                                        onPreviewImage={setPreviewImage}
                                    />
                                </td>

                                <td className="px-3 py-3 font-bold text-slate-700">
                                    {student.student_code || "-"}
                                </td>

                                <td className="px-3 py-3">
                                    <div className="font-black text-slate-800">
                                        {student.full_name ||
                                            `${student.prefix || ""}${student.first_name || ""} ${student.last_name || ""}`}
                                    </div>

                                    <div className="text-xs font-medium text-slate-400">
                                        {student.citizen_id || "ไม่มีเลขบัตรประชาชน"}
                                    </div>
                                </td>

                                <td className="px-3 py-3 text-slate-600">
                                    {student.gender_label || genderLabel(student.gender)}
                                </td>

                                <td className="px-3 py-3 text-slate-600">
                                    {student.phone || "-"}
                                </td>

                                <td className="px-3 py-3">
                                    <StatusBadge student={student} />
                                </td>

                                <td className="px-3 py-3">
                                    <ActionButtons
                                        student={student}
                                        onView={onView}
                                        onGuardians={onGuardians}
                                        onEdit={onEdit}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {previewImage && (
                <ImagePreviewModal
                    image={previewImage.image}
                    title={previewImage.title}
                    onClose={() => setPreviewImage(null)}
                />
            )}
        </>
    );
}

function StudentMobileCard({ student, onView, onGuardians, onEdit, onPreviewImage }) {
    return (
        <div className="rounded-[1.5rem] border border-violet-100 bg-white p-3 shadow-sm">
            <div className="flex gap-3">
                <StudentPhoto
                    student={student}
                    onPreviewImage={onPreviewImage}
                    size="large"
                />

                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <div className="truncate text-base font-black text-slate-800">
                                {student.full_name ||
                                    `${student.prefix || ""}${student.first_name || ""} ${student.last_name || ""}`}
                            </div>

                            <div className="mt-0.5 text-xs font-bold text-violet-600">
                                {student.student_code || "-"}
                            </div>
                        </div>

                        <StatusBadge student={student} />
                    </div>

                    <div className="mt-2 grid gap-1 text-xs font-medium text-slate-500">
                        <div>เพศ: {student.gender_label || genderLabel(student.gender)}</div>
                        <div>โทร: {student.phone || "-"}</div>
                    </div>

                    <div className="mt-3 flex justify-end gap-2">
                        <ActionButtons
                            student={student}
                            onView={onView}
                            onGuardians={onGuardians}
                            onEdit={onEdit}
                            compact
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

function StudentPhoto({ student, onPreviewImage, size = "normal" }) {
    const imageSize =
        size === "large" ? "h-20 w-20" : "h-12 w-12";

    if (!student.photo_url) {
        return (
            <div
                className={[
                    "flex shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-300 ring-1 ring-violet-100",
                    imageSize,
                ].join(" ")}
            >
                <ImageIcon size={size === "large" ? 28 : 20} />
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={() =>
                onPreviewImage?.({
                    image: student.photo_url,
                    title: student.full_name || "รูปนักเรียน",
                })
            }
            className={[
                "shrink-0 overflow-hidden rounded-2xl ring-1 ring-violet-100 transition hover:scale-105 hover:ring-violet-300",
                imageSize,
            ].join(" ")}
            title="กดเพื่อดูรูปใหญ่"
        >
            <img
                src={student.photo_url}
                alt={student.full_name || "student"}
                className="h-full w-full object-cover"
            />
        </button>
    );
}

function ActionButtons({ student, onView, onGuardians, onEdit, compact = false }) {
    return (
        <div className="flex flex-wrap justify-end gap-2">
            <button
                type="button"
                onClick={() => onView?.(student)}
                className={[
                    "inline-flex items-center gap-1 rounded-xl bg-sky-500 font-bold text-white hover:bg-sky-600",
                    compact ? "px-3 py-1.5 text-xs" : "px-3 py-1.5 text-xs",
                ].join(" ")}
            >
                <ViewIcon size={14} />
                ดู
            </button>

            {onGuardians && (
                <button
                    type="button"
                    onClick={() => onGuardians?.(student)}
                    className={[
                        "inline-flex items-center gap-1 rounded-xl bg-indigo-500 font-bold text-white hover:bg-indigo-600",
                        compact ? "px-3 py-1.5 text-xs" : "px-3 py-1.5 text-xs",
                    ].join(" ")}
                >
                    <GuardianIcon size={14} />
                    ผู้ปกครอง
                </button>
            )}

            <button
                type="button"
                onClick={() => onEdit?.(student)}
                className={[
                    "inline-flex items-center gap-1 rounded-xl bg-yellow-400 font-bold text-white hover:bg-yellow-500",
                    compact ? "px-3 py-1.5 text-xs" : "px-3 py-1.5 text-xs",
                ].join(" ")}
            >
                <EditIcon size={14} />
                แก้ไข
            </button>
        </div>
    );
}

function StatusBadge({ student }) {
    const isStudying = student.status === "studying";

    return (
        <span
            className={[
                "inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-bold",
                isStudying
                    ? "bg-green-100 text-green-700"
                    : "bg-slate-100 text-slate-500",
            ].join(" ")}
        >
            {student.status_label || statusLabel(student.status)}
        </span>
    );
}

function ImagePreviewModal({ image, title, onClose }) {
    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 px-4 py-6"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-3xl rounded-[2rem] bg-white p-3 shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white shadow-lg backdrop-blur hover:bg-black/80"
                    title="ปิด"
                >
                    <CloseIcon size={22} />
                </button>

                <img
                    src={image}
                    alt={title || "preview"}
                    className="max-h-[75vh] w-full rounded-[1.5rem] object-contain"
                />

                {title && (
                    <div className="px-2 pt-3 text-center text-sm font-bold text-slate-700">
                        {title}
                    </div>
                )}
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