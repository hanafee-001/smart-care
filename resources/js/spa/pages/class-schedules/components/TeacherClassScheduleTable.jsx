import {
    Pencil as IconEdit,
    Trash2 as IconTrash,
    Clock as IconClock,
    MapPin as IconRoom,
    Users as IconUsers,
    BookOpen as IconSubject,
} from "lucide-react";
import { getWeekDayLabel } from "@/utils/schoolDays";

export default function TeacherClassScheduleTable({
    classSchedules = [],
    onEdit,
    onDelete,
}) {
    if (classSchedules.length === 0) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
                ยังไม่มีรายการตารางสอนในภาคเรียนนี้
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {/* Mobile First Card */}
            <div className="space-y-3 lg:hidden">
                {classSchedules.map((item) => (
                    <div
                        key={item.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 text-xs font-bold text-blue-600">
                                    <IconSubject size={15} />
                                    {item.subject?.subject_code || "-"}
                                </div>

                                <h3 className="mt-1 line-clamp-2 text-base font-black text-slate-800">
                                    {item.subject?.name_th || "-"}
                                </h3>
                            </div>

                            <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                                {getWeekDayLabel(item.day_of_week)}
                            </span>
                        </div>

                        <div className="mt-3 grid gap-2 text-sm text-slate-600">
                            <div className="flex items-center gap-2">
                                <IconClock size={16} className="text-slate-400" />
                                คาบ {item.period_start} - {item.period_end}
                            </div>

                            <div className="flex items-center gap-2">
                                <IconRoom size={16} className="text-slate-400" />
                                ห้อง {item.room || "-"}
                            </div>

                            <div className="flex items-start gap-2">
                                <IconUsers
                                    size={16}
                                    className="mt-0.5 text-slate-400"
                                />
                                <div className="flex flex-wrap gap-1">
                                    {(item.student_groups || []).length > 0 ? (
                                        item.student_groups.map((group) => (
                                            <span
                                                key={group.id}
                                                className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600"
                                            >
                                                {group.short_name_th ||
                                                    group.name_th}
                                            </span>
                                        ))
                                    ) : (
                                        <span>-</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => onEdit(item)}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-50 px-3 py-2 text-sm font-bold text-yellow-700 hover:bg-yellow-100"
                            >
                                <IconEdit size={16} />
                                แก้ไข
                            </button>

                            <button
                                type="button"
                                onClick={() => onDelete(item)}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-100"
                            >
                                <IconTrash size={16} />
                                ลบ
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 lg:block">
                <table className="w-full border-collapse bg-white">
                    <thead>
                        <tr className="border-b bg-slate-50 text-left text-sm text-slate-600">
                            <th className="p-3">วัน</th>
                            <th className="p-3">คาบ</th>
                            <th className="p-3">รายวิชา</th>
                            <th className="p-3">กลุ่มเรียน</th>
                            <th className="p-3">ห้อง</th>
                            <th className="p-3 text-right">จัดการ</th>
                        </tr>
                    </thead>

                    <tbody>
                        {classSchedules.map((item) => (
                            <tr
                                key={item.id}
                                className="border-b text-sm hover:bg-slate-50"
                            >
                                <td className="p-3 font-bold text-slate-700">
                                    {getWeekDayLabel(item.day_of_week)}
                                </td>

                                <td className="p-3 text-slate-600">
                                    {item.period_start} - {item.period_end}
                                </td>

                                <td className="p-3">
                                    <div className="font-bold text-slate-800">
                                        {item.subject?.name_th || "-"}
                                    </div>
                                    <div className="text-xs text-slate-500">
                                        {item.subject?.subject_code || "-"}
                                    </div>
                                </td>

                                <td className="p-3">
                                    <div className="flex flex-wrap gap-1">
                                        {(item.student_groups || []).map(
                                            (group) => (
                                                <span
                                                    key={group.id}
                                                    className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600"
                                                >
                                                    {group.short_name_th ||
                                                        group.name_th}
                                                </span>
                                            )
                                        )}
                                    </div>
                                </td>

                                <td className="p-3 text-slate-600">
                                    {item.room || "-"}
                                </td>

                                <td className="p-3">
                                    <div className="flex justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => onEdit(item)}
                                            className="rounded-xl bg-yellow-50 px-3 py-2 text-xs font-bold text-yellow-700 hover:bg-yellow-100"
                                        >
                                            แก้ไข
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onDelete(item)}
                                            className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-100"
                                        >
                                            ลบ
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}