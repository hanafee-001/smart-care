import {
    Pencil as IconEdit,
    Trash2 as IconTrash2,
    BookOpen as IconSubject,
    Hash as IconCode,
    Building2 as IconDepartment,
    GraduationCap as IconEducation,
    Tags as IconType,
    Clock3 as IconHours,
    FileText as IconDescription,
    Layers3 as IconCategory,
} from "lucide-react";

import AdminPagination from "@/admin/Components/AdminPagination";

import {
    editButtonClass,
    deleteButtonClass,
} from "@/admin/utils/actionButtonClasses";

export default function SubjectTable({ subjects, onEdit, onDelete }) {
    const rows = subjects?.data || [];

    return (
        <div className="mt-5">
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="border-b bg-slate-50 text-left text-sm text-slate-600">
                            <th className="px-3 py-3">รหัสวิชา</th>
                            <th className="px-3 py-3">ชื่อรายวิชา</th>
                            <th className="px-3 py-3">ระดับ</th>
                            <th className="px-3 py-3">ประเภทวิชา</th>
                            <th className="px-3 py-3">หมวดวิชา</th>
                            <th className="px-3 py-3">ท-ป-น</th>
                            <th className="px-3 py-3">แผนกผู้ดูแล</th>
                            <th className="px-3 py-3">สถานะ</th>
                            <th className="px-3 py-3 text-right">จัดการ</th>
                        </tr>
                    </thead>

                    <tbody>
                        {rows.length > 0 ? (
                            rows.map((subject) => (
                                <tr
                                    key={subject.id}
                                    className="border-b text-sm hover:bg-slate-50"
                                >
                                    <td className="whitespace-nowrap px-3 py-3 font-semibold text-slate-700">
                                        {subject.subject_code || "-"}
                                    </td>

                                    <td className="min-w-[220px] px-3 py-3">
                                        <div className="font-semibold text-slate-800">
                                            {subject.name_th || "-"}
                                        </div>

                                        <div className="text-xs text-slate-500">
                                            {subject.short_name_th ||
                                                subject.name_en ||
                                                "-"}
                                        </div>

                                        {subject.is_shared_subject && (
                                            <span className="mt-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                                                วิชาเรียนร่วม
                                            </span>
                                        )}
                                    </td>

                                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                                        {formatEducationLevel(subject)}
                                    </td>

                                    <td className="min-w-[180px] px-3 py-3 text-slate-600">
                                        <div className="font-semibold text-slate-700">
                                            {subject.vocational_category_label ||
                                                "-"}
                                        </div>
                                        <div className="text-xs text-slate-500">
                                            รหัส{" "}
                                            {subject.vocational_category_code ||
                                                "-"}
                                            /
                                            {subject.field_code || "-"}
                                        </div>
                                    </td>

                                    <td className="min-w-[180px] px-3 py-3">
                                        <SubjectTypeBadge subject={subject} />
                                    </td>

                                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                                        {formatCredit(subject)}
                                    </td>

                                    <td className="min-w-[160px] px-3 py-3 text-slate-600">
                                        {formatDepartment(subject)}
                                    </td>

                                    <td className="px-3 py-3">
                                        <ActiveBadge
                                            isActive={subject.is_active}
                                        />
                                    </td>

                                    <td className="px-3 py-3">
                                        <div className="flex justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => onEdit(subject)}
                                                className={editButtonClass}
                                            >
                                                <IconEdit size={14} />
                                                แก้ไข
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onDelete(subject)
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
                                    colSpan="9"
                                    className="px-4 py-8 text-center text-sm text-slate-500"
                                >
                                    ไม่พบข้อมูลรายวิชา
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="space-y-3 md:hidden">
                {rows.length > 0 ? (
                    rows.map((subject) => (
                        <article
                            key={subject.id}
                            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                        >
                            <div className="flex items-start gap-3">
                                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                                    <IconSubject size={26} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="line-clamp-2 text-base font-bold text-slate-800">
                                                {subject.name_th || "-"}
                                            </h3>

                                            <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
                                                <IconCode size={13} />
                                                <span>
                                                    {subject.subject_code ||
                                                        "-"}
                                                </span>
                                            </p>
                                        </div>

                                        <ActiveBadge
                                            isActive={subject.is_active}
                                        />
                                    </div>

                                    <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                                        <IconType
                                            size={14}
                                            className="mt-0.5 shrink-0"
                                        />

                                        <span className="line-clamp-2">
                                            {subject.subject_type_label ||
                                                "ไม่ระบุหมวดวิชา"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                <InfoLine
                                    icon={<IconEducation size={14} />}
                                    label="ระดับ"
                                    value={formatEducationLevel(subject)}
                                />

                                <InfoLine
                                    icon={<IconCategory size={14} />}
                                    label="ประเภทวิชา"
                                    value={
                                        subject.vocational_category_label ||
                                        "-"
                                    }
                                />

                                <InfoLine
                                    icon={<IconDepartment size={14} />}
                                    label="แผนกผู้ดูแล"
                                    value={formatDepartment(subject)}
                                />

                                <InfoLine
                                    icon={<IconHours size={14} />}
                                    label="ท-ป-น"
                                    value={formatCredit(subject)}
                                />

                                <InfoLine
                                    icon={<IconDescription size={14} />}
                                    label="ชื่อย่อ"
                                    value={
                                        subject.short_name_th ||
                                        subject.name_en ||
                                        "-"
                                    }
                                />
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                                <SubjectTypeBadge subject={subject} />

                                {subject.is_shared_subject && (
                                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                                        วิชาเรียนร่วม
                                    </span>
                                )}
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => onEdit(subject)}
                                    className={`${editButtonClass} justify-center`}
                                >
                                    <IconEdit size={14} />
                                    แก้ไข
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onDelete(subject)}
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
                        ไม่พบข้อมูลรายวิชา
                    </div>
                )}
            </div>

            <AdminPagination links={subjects?.links} />
        </div>
    );
}

function formatDepartment(subject) {
    if (!subject.department) {
        return "-";
    }

    const name = subject.department.name_th || "-";
    const shortName = subject.department.short_name_th;

    return shortName ? `${shortName} - ${name}` : name;
}

function formatEducationLevel(subject) {
    return (
        subject.education_level_from_code_label ||
        subject.education_level?.short_name_th ||
        subject.education_level?.name_th ||
        "-"
    );
}

function formatCredit(subject) {
    return `${subject.theory_hours || 0}-${subject.practice_hours || 0}-${
        Number(subject.credit) || 0
    }`;
}

function SubjectTypeBadge({ subject }) {
    return (
        <span className="inline-flex w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            {subject.subject_type_label || "ไม่ระบุหมวดวิชา"}
        </span>
    );
}

function ActiveBadge({ isActive }) {
    return (
        <span
            className={`inline-flex w-fit shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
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
