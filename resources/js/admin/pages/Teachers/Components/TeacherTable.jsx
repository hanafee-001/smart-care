import AdminPagination from "@/admin/Components/AdminPagination";
import {
    editButtonClass,
    deleteButtonClass,
} from "@/admin/utils/actionButtonClasses";


import {
    Edit as IconEdit,
    Trash2 as IconDelete,
    Phone as IconPhone,
    Mail as IconMail,
    Building2 as IconDepartment,
    Briefcase as IconPosition,
    UserRound as IconTeacher,
} from "lucide-react";

export default function TeacherTable({ teachers, onEdit, onDelete }) {
    const teacherItems = teachers?.data || [];

    return (
        <div className="mt-5">
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="border-b bg-slate-50 text-slate-600">
                            <th className="px-4 py-3">ชื่อ-สกุล</th>
                            <th className="px-4 py-3">แผนก</th>
                            <th className="px-4 py-3">ตำแหน่ง</th>
                            <th className="px-4 py-3">ติดต่อ</th>
                            <th className="px-4 py-3">สถานะ</th>
                            <th className="px-4 py-3 text-right">จัดการ</th>
                        </tr>
                    </thead>

                    <tbody>
                        {teacherItems.length > 0 ? (
                            teacherItems.map((teacher) => (
                                <tr
                                    key={teacher.id}
                                    className="border-b hover:bg-slate-50"
                                >
                                    <td className="px-4 py-3">
                                        <div className="font-medium text-slate-800">
                                            {teacher.full_name || "-"}
                                        </div>

                                        {teacher.citizen_id && (
                                            <div className="text-xs text-slate-400">
                                                เลขบัตร: {teacher.citizen_id}
                                            </div>
                                        )}
                                    </td>

                                    <td className="px-4 py-3">
                                        {teacher.department ? (
                                            <>
                                                {teacher.department.name_th}
                                                {teacher.department
                                                    .short_name_th && (
                                                    <span className="text-slate-400">
                                                        {" "}
                                                        (
                                                        {
                                                            teacher.department
                                                                .short_name_th
                                                        }
                                                        )
                                                    </span>
                                                )}
                                            </>
                                        ) : (
                                            "-"
                                        )}
                                    </td>

                                    <td className="px-4 py-3">
                                        {teacher.position || "-"}
                                    </td>

                                    <td className="px-4 py-3">
                                        <div>{teacher.phone || "-"}</div>
                                        <div className="text-xs text-slate-400">
                                            {teacher.email || "-"}
                                        </div>
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="flex flex-col items-start gap-1">
                                            <ActiveBadge
                                                isActive={teacher.is_active}
                                            />
                                            <UserBadge
                                                hasUser={Boolean(teacher.user)}
                                            />
                                        </div>
                                    </td>

                                    <td className="px-4 py-3 text-right">
                                        <div className="flex justify-end gap-1">
                                            <button
                                                type="button"
                                                onClick={() => onEdit(teacher)}
                                                className={editButtonClass}
                                            >
                                                <IconEdit size={14} />
                                                แก้ไข
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onDelete(teacher)
                                                }
                                                className={deleteButtonClass}
                                            >
                                                <IconDelete size={14} />
                                                ลบ
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td
                                    colSpan="6"
                                    className="px-4 py-8 text-center text-slate-500"
                                >
                                    ไม่พบข้อมูลครู
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="space-y-3 md:hidden">
                {teacherItems.length > 0 ? (
                    teacherItems.map((teacher) => (
                        <article
                            key={teacher.id}
                            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                        >
                            <div className="flex items-start gap-3">
                                <div
                                    className="
                                        flex h-14 w-14 shrink-0 items-center
                                        justify-center rounded-2xl bg-blue-50
                                        text-blue-600
                                    "
                                >
                                    <IconTeacher size={26} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="truncate text-base font-bold text-slate-800">
                                                {teacher.full_name || "-"}
                                            </h3>

                                            <p className="mt-0.5 text-xs font-semibold text-slate-500">
                                                {teacher.citizen_id
                                                    ? `เลขบัตร ${teacher.citizen_id}`
                                                    : "ไม่ระบุเลขบัตร"}
                                            </p>
                                        </div>

                                        <ActiveBadge
                                            isActive={teacher.is_active}
                                        />
                                    </div>

                                    <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                                        <IconDepartment
                                            size={14}
                                            className="mt-0.5 shrink-0"
                                        />
                                        <span className="line-clamp-2">
                                            {teacher.department?.name_th ||
                                                "ไม่ระบุแผนก"}
                                            {teacher.department
                                                ?.short_name_th
                                                ? ` (${teacher.department.short_name_th})`
                                                : ""}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                <InfoLine
                                    icon={<IconPosition size={14} />}
                                    label="ตำแหน่ง"
                                    value={teacher.position}
                                />

                                <InfoLine
                                    icon={<IconPhone size={14} />}
                                    label="โทร"
                                    value={teacher.phone}
                                />

                                <InfoLine
                                    icon={<IconMail size={14} />}
                                    label="อีเมล"
                                    value={teacher.email}
                                />

                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-slate-500">
                                        บัญชีผู้ใช้
                                    </span>
                                    <UserBadge hasUser={Boolean(teacher.user)} />
                                </div>
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => onEdit(teacher)}
                                    className={`${editButtonClass} justify-center`}
                                >
                                    <IconEdit size={14} />
                                    แก้ไข
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onDelete(teacher)}
                                    className={`${deleteButtonClass} justify-center`}
                                >
                                    <IconDelete size={14} />
                                    ลบ
                                </button>
                            </div>
                        </article>
                    ))
                ) : (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                        ไม่พบข้อมูลครู
                    </div>
                )}
            </div>

            <AdminPagination links={teachers?.links} />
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

function UserBadge({ hasUser }) {
    return (
        <span
            className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                hasUser
                    ? "bg-blue-100 text-blue-700"
                    : "bg-slate-100 text-slate-500"
            }`}
        >
            {hasUser ? "มีบัญชี" : "ยังไม่มีบัญชี"}
        </span>
    );
}