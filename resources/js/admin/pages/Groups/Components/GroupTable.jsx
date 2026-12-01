import AdminPagination from "@/admin/Components/AdminPagination";
import {
    Edit as IconEdit,
    Trash2 as IconTrash2,
    Users as IconGroup,
    Hash as IconCode,
    Building2 as IconDepartment,
    BookOpen as IconProgram,
    GraduationCap as IconEducation,
    CalendarDays as IconYear,
    DoorOpen as IconRoom,
    UserRoundCheck as IconAdvisor,
    FileText as IconDescription,
} from "lucide-react";

import {
    editButtonClass,
    deleteButtonClass,
} from "@/admin/utils/actionButtonClasses";

export default function GroupTable({ groups, onEdit, onDelete }) {
    const groupItems = groups?.data || [];

    return (
        <div className="mt-5">
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="border-b bg-slate-50 text-slate-600">
                            <th className="px-4 py-3">รหัสกลุ่ม</th>
                            <th className="px-4 py-3">กลุ่มเรียน</th>
                            <th className="px-4 py-3">แผนก / สาขา</th>
                            <th className="px-4 py-3">ระดับ / ปีที่เข้า</th>
                            <th className="px-4 py-3">ห้อง</th>
                            <th className="px-4 py-3">ครูที่ปรึกษา</th>
                            <th className="px-4 py-3">สถานะ</th>
                            <th className="px-4 py-3 text-right">จัดการ</th>
                        </tr>
                    </thead>

                    <tbody>
                        {groupItems.length > 0 ? (
                            groupItems.map((group) => (
                                <tr
                                    key={group.id}
                                    className="border-b hover:bg-slate-50"
                                >
                                    <td className="px-4 py-3 font-medium text-slate-700">
                                        {group.group_code || "-"}
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="font-semibold text-slate-800">
                                            {group.name_th || "-"}
                                        </div>

                                        <div className="text-xs text-slate-400">
                                            {group.short_name_th || "-"}
                                        </div>
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="text-slate-700">
                                            {group.department?.short_name_th ||
                                                group.department?.name_th ||
                                                "-"}
                                        </div>

                                        <div className="text-xs text-slate-400">
                                            {group.program?.short_name_th ||
                                                group.program?.name_th ||
                                                "-"}
                                        </div>
                                    </td>

                                    <td className="px-4 py-3">
                                        <div>
                                            {group.education_level
                                                ?.short_name_th ||
                                                group.education_level?.name_th ||
                                                "-"}
                                        </div>

                                        <div className="text-xs text-slate-400">
                                            เข้า{" "}
                                            {group.entry_academic_year
                                                ?.name_th || "-"}{" "}
                                            / ปี {group.year_level || "-"}
                                        </div>
                                    </td>

                                    <td className="px-4 py-3">
                                        {group.room || "-"}
                                    </td>

                                    <td className="px-4 py-3">
                                        <AdvisorList group={group} />
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="flex flex-col items-start gap-1.5">
                                            <StatusBadge
                                                status={group.status}
                                                label={group.status_label}
                                            />

                                            <ActiveBadge
                                                isActive={group.is_active}
                                            />
                                        </div>
                                    </td>

                                    <td className="px-4 py-3 text-right">
                                        <div className="flex justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => onEdit(group)}
                                                className={editButtonClass}
                                            >
                                                <IconEdit size={14} />
                                                แก้ไข
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => onDelete(group)}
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
                                    colSpan="8"
                                    className="px-4 py-8 text-center text-slate-500"
                                >
                                    ไม่พบข้อมูลกลุ่มเรียน
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card List */}
            <div className="space-y-3 md:hidden">
                {groupItems.length > 0 ? (
                    groupItems.map((group) => (
                        <article
                            key={group.id}
                            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                        >
                            <div className="flex items-start gap-3">
                                <div
                                    className="
                                        flex h-14 w-14 shrink-0 items-center
                                        justify-center rounded-2xl bg-violet-50
                                        text-violet-600
                                    "
                                >
                                    <IconGroup size={26} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="line-clamp-2 text-base font-bold text-slate-800">
                                                {group.name_th || "-"}
                                            </h3>

                                            <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
                                                <IconCode size={13} />
                                                <span>
                                                    {group.group_code || "-"}
                                                </span>
                                            </p>
                                        </div>

                                        <StatusBadge
                                            status={group.status}
                                            label={group.status_label}
                                        />
                                    </div>

                                    <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                                        <IconProgram
                                            size={14}
                                            className="mt-0.5 shrink-0"
                                        />

                                        <span className="line-clamp-2">
                                            {group.program?.short_name_th ||
                                                group.program?.name_th ||
                                                "ไม่ระบุสาขาวิชา"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                <InfoLine
                                    icon={<IconDepartment size={14} />}
                                    label="แผนก"
                                    value={
                                        group.department?.short_name_th ||
                                        group.department?.name_th
                                    }
                                />

                                <InfoLine
                                    icon={<IconEducation size={14} />}
                                    label="ระดับ"
                                    value={
                                        group.education_level?.short_name_th ||
                                        group.education_level?.name_th
                                    }
                                />

                                <InfoLine
                                    icon={<IconYear size={14} />}
                                    label="ปีที่เข้า"
                                    value={
                                        group.entry_academic_year?.name_th
                                            ? `ปีการศึกษา ${group.entry_academic_year.name_th} / ปี ${group.year_level || "-"}`
                                            : null
                                    }
                                />

                                <InfoLine
                                    icon={<IconRoom size={14} />}
                                    label="ห้อง"
                                    value={group.room}
                                />

                                <InfoLine
                                    icon={<IconDescription size={14} />}
                                    label="รายละเอียด"
                                    value={group.description}
                                />

                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-slate-500">
                                        การใช้งาน
                                    </span>

                                    <ActiveBadge isActive={group.is_active} />
                                </div>
                            </div>

                            <div className="mt-3 rounded-xl border border-slate-100 bg-white p-3">
                                <div className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
                                    <IconAdvisor size={15} />
                                    ครูที่ปรึกษา
                                </div>

                                <MobileAdvisorList group={group} />
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => onEdit(group)}
                                    className={`${editButtonClass} justify-center`}
                                >
                                    <IconEdit size={14} />
                                    แก้ไข
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onDelete(group)}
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
                        ไม่พบข้อมูลกลุ่มเรียน
                    </div>
                )}
            </div>

            <AdminPagination links={groups?.links} />

            {/* {groups?.links?.length > 3 && (
                <div className="mt-4 flex flex-wrap gap-2">
                    {groups.links.map((link, index) => (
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

function teacherName(teacher) {
    if (!teacher) return "-";

    if (teacher.full_name) {
        return teacher.full_name;
    }

    return [teacher.prefix, teacher.first_name, teacher.last_name]
        .filter(Boolean)
        .join(" ");
}

function AdvisorList({ group }) {
    if (!group.advisors || group.advisors.length === 0) {
        return <span className="text-slate-400">-</span>;
    }

    return (
        <div className="space-y-1">
            {group.advisors.map((teacher) => (
                <div key={teacher.id} className="text-slate-700">
                    {teacherName(teacher)}

                    {teacher.pivot?.is_primary && (
                        <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700">
                            หลัก
                        </span>
                    )}
                </div>
            ))}
        </div>
    );
}

function MobileAdvisorList({ group }) {
    if (!group.advisors || group.advisors.length === 0) {
        return (
            <div className="rounded-xl bg-slate-50 px-3 py-3 text-center text-xs text-slate-400">
                ยังไม่ได้กำหนดครูที่ปรึกษา
            </div>
        );
    }

    return (
        <div className="space-y-2">
            {group.advisors.map((teacher) => (
                <div
                    key={teacher.id}
                    className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700"
                >
                    <div className="font-semibold text-slate-800">
                        {teacherName(teacher)}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-slate-500">
                        <span>
                            {teacher.department?.short_name_th ||
                                teacher.department?.name_th ||
                                "ไม่ระบุแผนก"}
                        </span>

                        {teacher.pivot?.is_primary && (
                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-blue-700">
                                ที่ปรึกษาหลัก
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

function StatusBadge({ status, label }) {
    const classes = {
        studying: "bg-green-100 text-green-700",
        graduated: "bg-blue-100 text-blue-700",
        inactive: "bg-slate-100 text-slate-500",
    };

    return (
        <span
            className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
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