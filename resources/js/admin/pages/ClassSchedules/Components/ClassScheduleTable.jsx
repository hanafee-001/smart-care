import {
    Pencil as IconEdit,
    Trash2 as IconTrash2,
    CalendarDays as IconTerm,
    BookOpen as IconSubject,
    UserRound as IconTeacher,
    Users as IconGroup,
    Clock3 as IconPeriod,
    DoorOpen as IconRoom,
} from "lucide-react";

import AdminPagination from "@/admin/Components/AdminPagination";

import {
    editButtonClass,
    deleteButtonClass,
} from "@/admin/utils/actionButtonClasses";

export default function ClassScheduleTable({
    classSchedules = { data: [], links: [] },
    onEdit,
    onDelete,
}) {
    const items = classSchedules?.data || [];

    return (
        <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="border-b bg-slate-50 text-left text-sm text-slate-600">
                            <th className="px-3 py-3">ภาคเรียน</th>
                            <th className="px-3 py-3">กลุ่มเรียน</th>
                            <th className="px-3 py-3">รายวิชา</th>
                            <th className="px-3 py-3">ครูผู้สอน</th>
                            <th className="px-3 py-3">วัน/คาบ</th>
                            <th className="px-3 py-3">เวลา</th>
                            <th className="px-3 py-3">ห้อง</th>
                            <th className="px-3 py-3">สถานะ</th>
                            <th className="px-3 py-3 text-right">จัดการ</th>
                        </tr>
                    </thead>

                    <tbody>
                        {items.length === 0 && (
                            <tr>
                                <td
                                    colSpan="9"
                                    className="px-3 py-8 text-center text-sm text-slate-500"
                                >
                                    ไม่พบข้อมูลตารางสอน
                                </td>
                            </tr>
                        )}

                        {items.map((item) => (
                            <tr
                                key={item.id}
                                className="border-b text-sm hover:bg-slate-50"
                            >
                                <td className="px-3 py-3">
                                    {formatTerm(item)}
                                </td>

                                <td className="px-3 py-3">
                                    {formatGroups(item)}
                                </td>

                                <td className="px-3 py-3">
                                    <div className="font-semibold text-slate-800">
                                        {item.subject?.name_th || "-"}
                                    </div>

                                    <div className="text-xs text-slate-500">
                                        {item.subject?.subject_code || ""}
                                    </div>
                                </td>

                                <td className="px-3 py-3">
                                    {item.teacher?.full_name || "-"}
                                </td>

                                <td className="px-3 py-3">
                                    <div>{item.day_label || "-"}</div>
                                    <div className="text-xs text-slate-500">
                                        {item.period_label || "-"}
                                    </div>
                                </td>

                                <td className="px-3 py-3">
                                    {item.time_label || "-"}
                                </td>

                                <td className="px-3 py-3">
                                    {item.room || "-"}
                                </td>

                                <td className="px-3 py-3">
                                    <ActiveBadge isActive={item.is_active} />
                                </td>

                                <td className="px-3 py-3">
                                    <div className="flex justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => onEdit(item)}
                                            className={editButtonClass}
                                        >
                                            <IconEdit size={14} />
                                            แก้ไข
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onDelete(item)}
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
                {items.length > 0 ? (
                    items.map((item) => (
                        <article
                            key={item.id}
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
                                    <IconSubject size={26} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="line-clamp-2 text-base font-bold text-slate-800">
                                                {item.subject?.name_th || "-"}
                                            </h3>

                                            <p className="mt-0.5 text-xs font-semibold text-slate-500">
                                                {item.subject?.subject_code ||
                                                    "ไม่ระบุรหัสวิชา"}
                                            </p>
                                        </div>

                                        <ActiveBadge
                                            isActive={item.is_active}
                                        />
                                    </div>

                                    <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                                        <IconTeacher
                                            size={14}
                                            className="mt-0.5 shrink-0"
                                        />

                                        <span className="line-clamp-2">
                                            {item.teacher?.full_name ||
                                                "ไม่ระบุครูผู้สอน"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                <InfoLine
                                    icon={<IconTerm size={14} />}
                                    label="ภาคเรียน"
                                    value={formatTerm(item)}
                                />

                                <InfoLine
                                    icon={<IconGroup size={14} />}
                                    label="กลุ่มเรียน"
                                    value={formatGroups(item)}
                                />

                                <InfoLine
                                    icon={<IconPeriod size={14} />}
                                    label="วัน/คาบ"
                                    value={`${item.day_label || "-"} / ${
                                        item.period_label || "-"
                                    }`}
                                />

                                <InfoLine
                                    icon={<IconPeriod size={14} />}
                                    label="เวลา"
                                    value={item.time_label}
                                />

                                <InfoLine
                                    icon={<IconRoom size={14} />}
                                    label="ห้อง"
                                    value={item.room}
                                />
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => onEdit(item)}
                                    className={`${editButtonClass} justify-center`}
                                >
                                    <IconEdit size={14} />
                                    แก้ไข
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onDelete(item)}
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
                        ไม่พบข้อมูลตารางสอน
                    </div>
                )}
            </div>

            <AdminPagination links={classSchedules?.links} />
        </>
    );
}

function formatTerm(item) {
    return item.academic_term?.academic_year?.name_th
        ? `${item.academic_term.academic_year.name_th}/${item.academic_term.term}`
        : "-";
}

function formatGroups(item) {
    if (item.student_groups?.length > 0) {
        return item.student_groups
            .map((group) => group.short_name_th || group.name_th || "-")
            .join(", ");
    }

    return item.student_group?.short_name_th || item.student_group?.name_th || "-";
}

function ActiveBadge({ isActive }) {
    return (
        <span
            className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                isActive
                    ? "bg-green-100 text-green-700"
                    : "bg-slate-100 text-slate-500"
            }`}
        >
            {isActive ? "ใช้งาน" : "ปิดใช้งาน"}
        </span>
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