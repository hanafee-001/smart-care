import AdminPagination from "@/admin/Components/AdminPagination";
import {
    Edit as IconEdit,
    Trash2 as IconTrash2,
    UserCheck,
    UserX,
    Phone as IconPhone,
    Mail as IconMail,
    MessageCircle as IconLine,
    Briefcase as IconOccupation,
    Users as IconStudents,
    UserRound as IconGuardian,
    IdCard as IconIdCard,
} from "lucide-react";

import {
    editButtonClass,
    deleteButtonClass,
} from "@/admin/utils/actionButtonClasses";

export default function GuardianTable({ guardians, onEdit, onDelete }) {
    const rows = guardians?.data || [];

    return (
        <div className="mt-5">
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="border-b bg-slate-50 text-left text-sm text-slate-600">
                            <th className="px-4 py-3">ผู้ปกครอง</th>
                            <th className="px-4 py-3">ติดต่อ</th>
                            <th className="px-4 py-3">นักเรียนที่ดูแล</th>
                            <th className="px-4 py-3">สถานะ</th>
                            <th className="px-4 py-3 text-right">จัดการ</th>
                        </tr>
                    </thead>

                    <tbody>
                        {rows.length === 0 && (
                            <tr>
                                <td
                                    colSpan="5"
                                    className="px-4 py-8 text-center text-sm text-slate-500"
                                >
                                    ไม่พบข้อมูลผู้ปกครอง
                                </td>
                            </tr>
                        )}

                        {rows.map((guardian) => (
                            <tr
                                key={guardian.id}
                                className="border-b text-sm hover:bg-slate-50"
                            >
                                <td className="px-4 py-3">
                                    <div className="font-semibold text-slate-800">
                                        {guardian.full_name || "-"}
                                    </div>

                                    <div className="text-xs text-slate-500">
                                        เลขบัตร: {guardian.citizen_id || "-"}
                                    </div>

                                    <div className="text-xs text-slate-500">
                                        อาชีพ: {guardian.occupation || "-"}
                                    </div>
                                </td>

                                <td className="px-4 py-3">
                                    <div>{guardian.phone || "-"}</div>

                                    <div className="text-xs text-slate-500">
                                        {guardian.email || "-"}
                                    </div>

                                    <div className="text-xs text-slate-500">
                                        Line: {guardian.line_id || "-"}
                                    </div>
                                </td>

                                <td className="px-4 py-3">
                                    <StudentList students={guardian.students} />
                                </td>

                                <td className="px-4 py-3">
                                    <div className="flex flex-col items-start gap-1.5">
                                        <ActiveBadge
                                            isActive={guardian.is_active}
                                        />

                                        <UserAccountBadge
                                            hasUser={Boolean(guardian.user)}
                                        />
                                    </div>
                                </td>

                                <td className="px-4 py-3 text-right">
                                    <div className="flex justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => onEdit(guardian)}
                                            className={editButtonClass}
                                        >
                                            <IconEdit size={14} />
                                            แก้ไข
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onDelete(guardian)}
                                            className={deleteButtonClass}
                                        >
                                            <IconTrash2 size={14} />
                                            ลบ
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card List */}
            <div className="space-y-3 md:hidden">
                {rows.length > 0 ? (
                    rows.map((guardian) => (
                        <article
                            key={guardian.id}
                            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                        >
                            <div className="flex items-start gap-3">
                                <div
                                    className="
                                        flex h-14 w-14 shrink-0 items-center
                                        justify-center rounded-2xl bg-pink-50
                                        text-pink-600
                                    "
                                >
                                    <IconGuardian size={26} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="truncate text-base font-bold text-slate-800">
                                                {guardian.full_name || "-"}
                                            </h3>

                                            <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
                                                <IconIdCard size={13} />
                                                <span className="truncate">
                                                    {guardian.citizen_id ||
                                                        "ไม่ระบุเลขบัตร"}
                                                </span>
                                            </p>
                                        </div>

                                        <ActiveBadge
                                            isActive={guardian.is_active}
                                        />
                                    </div>

                                    <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                                        <IconOccupation
                                            size={14}
                                            className="mt-0.5 shrink-0"
                                        />
                                        <span className="line-clamp-2">
                                            {guardian.occupation ||
                                                "ไม่ระบุอาชีพ"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                <InfoLine
                                    icon={<IconPhone size={14} />}
                                    label="โทร"
                                    value={guardian.phone}
                                />

                                <InfoLine
                                    icon={<IconMail size={14} />}
                                    label="อีเมล"
                                    value={guardian.email}
                                />

                                <InfoLine
                                    icon={<IconLine size={14} />}
                                    label="Line"
                                    value={guardian.line_id}
                                />

                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-slate-500">
                                        บัญชีผู้ใช้
                                    </span>

                                    <UserAccountBadge
                                        hasUser={Boolean(guardian.user)}
                                    />
                                </div>
                            </div>

                            <div className="mt-3 rounded-xl border border-slate-100 bg-white p-3">
                                <div className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
                                    <IconStudents size={15} />
                                    นักเรียนที่ดูแล
                                </div>

                                <MobileStudentList
                                    students={guardian.students}
                                />
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => onEdit(guardian)}
                                    className={`${editButtonClass} justify-center`}
                                >
                                    <IconEdit size={14} />
                                    แก้ไข
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onDelete(guardian)}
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
                        ไม่พบข้อมูลผู้ปกครอง
                    </div>
                )}
            </div>

            <AdminPagination links={guardians?.links} />

            {/* {guardians?.links?.length > 3 && (
                <div className="mt-4 flex flex-wrap gap-2">
                    {guardians.links.map((link, index) => (
                        <button
                            key={index}
                            type="button"
                            disabled={!link.url}
                            onClick={() =>
                                link.url && window.location.assign(link.url)
                            }
                            className={`rounded-lg px-3 py-1.5 text-sm ${
                                link.active
                                    ? "bg-blue-600 text-white"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            } disabled:cursor-not-allowed disabled:opacity-50`}
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    ))}
                </div>
            )} */}
        </div>
    );
}

function StudentList({ students = [] }) {
    if (!students?.length) {
        return <span className="text-slate-400">ยังไม่ได้ผูกนักเรียน</span>;
    }

    return (
        <div className="space-y-1">
            {students.map((student) => (
                <div
                    key={student.id}
                    className="rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-700"
                >
                    <div className="font-medium">
                        {student.full_name || "-"}
                    </div>

                    <div className="text-slate-500">
                        {student.student_code || "-"} |{" "}
                        {student.student_group?.short_name_th ||
                            student.student_group?.name_th ||
                            "-"}
                    </div>

                    <div className="text-slate-500">
                        ความสัมพันธ์: {student.pivot?.relationship || "-"}

                        {student.pivot?.is_primary && (
                            <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-blue-700">
                                หลัก
                            </span>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}

function MobileStudentList({ students = [] }) {
    if (!students?.length) {
        return (
            <div className="rounded-xl bg-slate-50 px-3 py-3 text-center text-xs text-slate-400">
                ยังไม่ได้ผูกนักเรียน
            </div>
        );
    }

    return (
        <div className="space-y-2">
            {students.map((student) => (
                <div
                    key={student.id}
                    className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700"
                >
                    <div className="font-semibold text-slate-800">
                        {student.full_name || "-"}
                    </div>

                    <div className="mt-0.5 text-slate-500">
                        {student.student_code || "-"} |{" "}
                        {student.student_group?.short_name_th ||
                            student.student_group?.name_th ||
                            "-"}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-slate-500">
                        <span>
                            ความสัมพันธ์:{" "}
                            {student.pivot?.relationship || "-"}
                        </span>

                        {student.pivot?.is_primary && (
                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-blue-700">
                                หลัก
                            </span>
                        )}
                    </div>
                </div>
            ))}
        </div>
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

function ActiveBadge({ isActive }) {
    return (
        <span
            className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                isActive
                    ? "bg-green-100 text-green-700"
                    : "bg-slate-100 text-slate-500"
            }`}
        >
            {isActive ? "ใช้งาน" : "ปิดใช้งาน"}
        </span>
    );
}

function UserAccountBadge({ hasUser }) {
    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${
                hasUser
                    ? "bg-blue-100 text-blue-700"
                    : "bg-amber-100 text-amber-700"
            }`}
        >
            {hasUser ? <UserCheck size={13} /> : <UserX size={13} />}
            {hasUser ? "มีบัญชี" : "ยังไม่มีบัญชี"}
        </span>
    );
}