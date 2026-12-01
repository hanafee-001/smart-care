import AdminPagination from "@/admin/Components/AdminPagination";
import {
    Edit as IconEdit,
    Trash2 as IconTrash2,
    BookOpen as IconProgram,
    Hash as IconCode,
    Building2 as IconDepartment,
    GraduationCap as IconEducation,
    Languages as IconLanguage,
    FileText as IconDescription,
} from "lucide-react";

import {
    editButtonClass,
    deleteButtonClass,
} from "@/admin/utils/actionButtonClasses";

export default function ProgramTable({ programs, onEdit, onDelete }) {
    const programItems = programs?.data || [];

    return (
        <div className="mt-5">
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="border-b bg-slate-50 text-slate-600">
                            <th className="px-4 py-3">รหัส</th>
                            <th className="px-4 py-3">ชื่อสาขาวิชา</th>
                            <th className="px-4 py-3">แผนก</th>
                            <th className="px-4 py-3">ระดับ</th>
                            <th className="px-4 py-3">สถานะ</th>
                            <th className="px-4 py-3 text-right">
                                จัดการ
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {programItems.length > 0 ? (
                            programItems.map((program) => (
                                <tr
                                    key={program.id}
                                    className="border-b hover:bg-slate-50"
                                >
                                    <td className="px-4 py-3 font-semibold text-slate-700">
                                        {program.code || "-"}
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="font-medium text-slate-800">
                                            {program.name_th || "-"}
                                            {program.short_name_th && (
                                                <span>
                                                    {" "}
                                                    ({program.short_name_th})
                                                </span>
                                            )}
                                        </div>

                                        <div className="text-xs text-slate-400">
                                            {program.name_en || "-"}
                                            {program.short_name_en && (
                                                <span>
                                                    {" "}
                                                    ({program.short_name_en})
                                                </span>
                                            )}
                                        </div>
                                    </td>

                                    <td className="px-4 py-3">
                                        {program.department ? (
                                            <>
                                                {program.department.name_th}

                                                {program.department
                                                    .short_name_th && (
                                                    <span className="text-slate-400">
                                                        {" "}
                                                        (
                                                        {
                                                            program.department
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
                                        {program.education_level
                                            ?.short_name_th ||
                                            program.education_level
                                                ?.name_th ||
                                            "-"}
                                    </td>

                                    <td className="px-4 py-3">
                                        <ActiveBadge
                                            isActive={program.is_active}
                                        />
                                    </td>

                                    <td className="px-4 py-3 text-right">
                                        <div className="flex justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onEdit(program)
                                                }
                                                className={editButtonClass}
                                            >
                                                <IconEdit size={14} />
                                                แก้ไข
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onDelete(program)
                                                }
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
                                    colSpan="6"
                                    className="px-4 py-8 text-center text-slate-500"
                                >
                                    ไม่พบข้อมูลสาขาวิชา
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card List */}
            <div className="space-y-3 md:hidden">
                {programItems.length > 0 ? (
                    programItems.map((program) => (
                        <article
                            key={program.id}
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
                                    <IconProgram size={26} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="truncate text-base font-bold text-slate-800">
                                                {program.name_th || "-"}
                                            </h3>

                                            <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
                                                <IconCode size={13} />
                                                <span>
                                                    {program.code || "-"}
                                                </span>

                                                {program.short_name_th && (
                                                    <span>
                                                        /{" "}
                                                        {
                                                            program.short_name_th
                                                        }
                                                    </span>
                                                )}
                                            </p>
                                        </div>

                                        <ActiveBadge
                                            isActive={program.is_active}
                                        />
                                    </div>

                                    <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                                        <IconLanguage
                                            size={14}
                                            className="mt-0.5 shrink-0"
                                        />
                                        <span className="line-clamp-2">
                                            {program.name_en || "-"}
                                            {program.short_name_en
                                                ? ` (${program.short_name_en})`
                                                : ""}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                <InfoLine
                                    icon={<IconDepartment size={14} />}
                                    label="แผนก"
                                    value={formatDepartment(program)}
                                />

                                <InfoLine
                                    icon={<IconEducation size={14} />}
                                    label="ระดับ"
                                    value={
                                        program.education_level
                                            ?.short_name_th ||
                                        program.education_level?.name_th
                                    }
                                />

                                <InfoLine
                                    icon={<IconDescription size={14} />}
                                    label="รายละเอียด"
                                    value={program.description}
                                />
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => onEdit(program)}
                                    className={`${editButtonClass} justify-center`}
                                >
                                    <IconEdit size={14} />
                                    แก้ไข
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onDelete(program)}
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
                        ไม่พบข้อมูลสาขาวิชา
                    </div>
                )}
            </div>

            <AdminPagination links={programs?.links} />

            {/* {programs?.links?.length > 3 && (
                <div className="mt-4 flex flex-wrap gap-2">
                    {programs.links.map((link, index) => (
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

function formatDepartment(program) {
    if (!program.department) {
        return "-";
    }

    const name = program.department.name_th || "-";
    const shortName = program.department.short_name_th;

    return shortName ? `${name} (${shortName})` : name;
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