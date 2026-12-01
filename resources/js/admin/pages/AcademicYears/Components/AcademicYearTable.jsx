import {
    Plus as IconPlus,
    Edit as IconEdit,
    Trash2 as IconTrash2,
    CalendarDays as IconYear,
    CalendarRange as IconTerm,
    Clock as IconDate,
    Globe2 as IconEnglish,
    CheckCircle2 as IconCurrent,
    Power as IconActive,
    Star as IconSetCurrent,
} from "lucide-react";

import AdminPagination from "@/admin/Components/AdminPagination";

import {
    editButtonClass,
    deleteButtonClass,
} from "@/admin/utils/actionButtonClasses";

export default function AcademicYearTable({
    academicYears,
    semesterLabel,
    formatDate,
    onCreateTerm,
    onEditYear,
    onEditTerm,
    onSetCurrentTerm,
    setDeleteTarget,
}) {
    const yearItems = academicYears?.data || [];

    if (!yearItems.length) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
                ไม่พบข้อมูลปีการศึกษา
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {yearItems.map((year) => (
                <section
                    key={year.id}
                    className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:p-5"
                >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div className="flex items-start gap-3">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                                <IconYear size={26} />
                            </div>

                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-lg font-bold text-slate-800">
                                        ปีการศึกษา {year.name_th}
                                    </h2>

                                    <ActiveBadge isActive={year.is_active} />
                                </div>

                                <div className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                                    <IconEnglish size={15} />
                                    <span>{year.name_en || "-"}</span>
                                </div>

                                {year.description && (
                                    <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                                        {year.description}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 md:flex md:flex-wrap md:justify-end">
                            <button
                                type="button"
                                onClick={() => onCreateTerm(year)}
                                className="
                                    inline-flex items-center justify-center gap-1
                                    rounded-lg bg-blue-600 px-3 py-2
                                    text-xs font-semibold text-white
                                    hover:bg-blue-700
                                "
                            >
                                <IconPlus size={14} />
                                เพิ่มภาคเรียน
                            </button>

                            <button
                                type="button"
                                onClick={() => onEditYear(year)}
                                className={`${editButtonClass} justify-center`}
                            >
                                <IconEdit size={14} />
                                แก้ไขปี
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    setDeleteTarget({
                                        type: "year",
                                        id: year.id,
                                        name: year.name_th,
                                    })
                                }
                                className={`${deleteButtonClass} justify-center`}
                            >
                                <IconTrash2 size={14} />
                                ลบปี
                            </button>
                        </div>
                    </div>

                    {/* Desktop Term Table */}
                    <div className="mt-4 hidden overflow-x-auto md:block">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b bg-slate-50 text-slate-600">
                                    <th className="px-4 py-3">ภาคเรียน</th>
                                    <th className="px-4 py-3">ช่วงเวลา</th>
                                    <th className="px-4 py-3">ปัจจุบัน</th>
                                    <th className="px-4 py-3">สถานะ</th>
                                    <th className="px-4 py-3 text-right">
                                        จัดการ
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {year.terms?.length > 0 ? (
                                    year.terms.map((term) => (
                                        <tr
                                            key={term.id}
                                            className="border-b hover:bg-slate-50"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="font-semibold text-slate-800">
                                                    {semesterLabel(term.term)}
                                                </div>
                                            </td>

                                            <td className="px-4 py-3 text-slate-600">
                                                {formatDate(term.start_date)} -{" "}
                                                {formatDate(term.end_date)}
                                            </td>

                                            <td className="px-4 py-3">
                                                <CurrentTermControl
                                                    term={term}
                                                    onSetCurrentTerm={
                                                        onSetCurrentTerm
                                                    }
                                                />
                                            </td>

                                            <td className="px-4 py-3">
                                                <ActiveBadge
                                                    isActive={term.is_active}
                                                />
                                            </td>

                                            <td className="px-4 py-3 text-right">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onEditTerm(
                                                                term,
                                                                year
                                                            )
                                                        }
                                                        className={
                                                            editButtonClass
                                                        }
                                                    >
                                                        <IconEdit size={14} />
                                                        แก้ไข
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setDeleteTarget({
                                                                type: "term",
                                                                id: term.id,
                                                                name: semesterLabel(
                                                                    term.term
                                                                ),
                                                            })
                                                        }
                                                        className={
                                                            deleteButtonClass
                                                        }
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
                                            colSpan="5"
                                            className="px-4 py-6 text-center text-slate-500"
                                        >
                                            ยังไม่มีภาคเรียน
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Term Card List */}
                    <div className="mt-4 space-y-3 md:hidden">
                        {year.terms?.length > 0 ? (
                            year.terms.map((term) => (
                                <article
                                    key={term.id}
                                    className="rounded-2xl border border-slate-100 bg-slate-50 p-3"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm">
                                            <IconTerm size={23} />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <h3 className="font-bold text-slate-800">
                                                        {semesterLabel(
                                                            term.term
                                                        )}
                                                    </h3>

                                                    <div className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
                                                        <IconDate
                                                            size={14}
                                                            className="mt-0.5 shrink-0"
                                                        />
                                                        <span>
                                                            {formatDate(
                                                                term.start_date
                                                            )}{" "}
                                                            -{" "}
                                                            {formatDate(
                                                                term.end_date
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>

                                                <ActiveBadge
                                                    isActive={term.is_active}
                                                />
                                            </div>

                                            <div className="mt-3">
                                                <CurrentTermControl
                                                    term={term}
                                                    onSetCurrentTerm={
                                                        onSetCurrentTerm
                                                    }
                                                    fullWidth
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-3 grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onEditTerm(term, year)
                                            }
                                            className={`${editButtonClass} justify-center`}
                                        >
                                            <IconEdit size={14} />
                                            แก้ไข
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setDeleteTarget({
                                                    type: "term",
                                                    id: term.id,
                                                    name: semesterLabel(
                                                        term.term
                                                    ),
                                                })
                                            }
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
                                ยังไม่มีภาคเรียน
                            </div>
                        )}
                    </div>
                </section>
            ))}

            <AdminPagination links={academicYears?.links} />
        </div>
    );
}

function CurrentTermControl({ term, onSetCurrentTerm, fullWidth = false }) {
    if (term.is_current) {
        return (
            <span
                className={`
                    inline-flex items-center justify-center gap-1 rounded-full
                    bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700
                    ${fullWidth ? "w-full" : ""}
                `}
            >
                <IconCurrent size={14} />
                ภาคเรียนปัจจุบัน
            </span>
        );
    }

    return (
        <button
            type="button"
            onClick={() => onSetCurrentTerm(term)}
            className={`
                inline-flex items-center justify-center gap-1 rounded-full
                bg-white px-3 py-1 text-xs font-semibold text-slate-600
                ring-1 ring-slate-200 hover:bg-blue-50 hover:text-blue-700
                ${fullWidth ? "w-full py-2" : ""}
            `}
        >
            <IconSetCurrent size={14} />
            ตั้งเป็นปัจจุบัน
        </button>
    );
}

function ActiveBadge({ isActive }) {
    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                isActive
                    ? "bg-green-100 text-green-700"
                    : "bg-slate-100 text-slate-500"
            }`}
        >
            <IconActive size={13} />
            {isActive ? "ใช้งาน" : "ปิดใช้งาน"}
        </span>
    );
}