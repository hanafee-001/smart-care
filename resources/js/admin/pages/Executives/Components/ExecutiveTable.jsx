import AdminPagination from "@/admin/Components/AdminPagination";
import {
    Edit as IconEdit,
    Trash2 as IconDelete,
    Phone as IconPhone,
    Mail as IconMail,
    Building2 as IconDivision,
    Briefcase as IconPosition,
    ShieldCheck as IconExecutive,
} from "lucide-react";

export default function ExecutiveTable({ executives, onEdit, onDelete }) {
    const rows = executives?.data || [];

    return (
        <div className="mt-5">
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="border-b bg-slate-50 text-left text-sm text-slate-600">
                            <th className="px-4 py-3">ชื่อผู้บริหาร</th>
                            <th className="px-4 py-3">ตำแหน่ง</th>
                            <th className="px-4 py-3">ฝ่าย</th>
                            <th className="px-4 py-3">ติดต่อ</th>
                            <th className="px-4 py-3 text-center">สถานะ</th>
                            <th className="px-4 py-3 text-right">จัดการ</th>
                        </tr>
                    </thead>

                    <tbody>
                        {rows.length === 0 && (
                            <tr>
                                <td
                                    colSpan="6"
                                    className="px-4 py-8 text-center text-sm text-slate-500"
                                >
                                    ไม่พบข้อมูลผู้บริหาร
                                </td>
                            </tr>
                        )}

                        {rows.map((executive) => (
                            <tr
                                key={executive.id}
                                className="border-b text-sm hover:bg-slate-50"
                            >
                                <td className="px-4 py-3">
                                    <div className="font-semibold text-slate-800">
                                        {executive.full_name || "-"}
                                    </div>
                                    <div className="text-xs text-slate-400">
                                        {executive.citizen_id || "-"}
                                    </div>
                                </td>

                                <td className="px-4 py-3 text-slate-700">
                                    {executive.position?.name_th || "-"}
                                </td>

                                <td className="px-4 py-3 text-slate-700">
                                    {executive.division?.name_th ||
                                        "ดูแลทุกฝ่าย"}
                                </td>

                                <td className="px-4 py-3 text-slate-700">
                                    <div>{executive.phone || "-"}</div>
                                    <div className="text-xs text-slate-400">
                                        {executive.email || "-"}
                                    </div>
                                </td>

                                <td className="px-4 py-3">
                                    <div className="flex flex-col items-center gap-2">
                                        <ActiveBadge
                                            isActive={executive.is_active}
                                        />
                                        <UserBadge
                                            hasUser={Boolean(
                                                executive.user_id ||
                                                    executive.user
                                            )}
                                        />
                                    </div>
                                </td>

                                <td className="px-4 py-3 text-right">
                                    <div className="flex justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => onEdit(executive)}
                                            className={editButtonClass}
                                        >
                                            <IconEdit size={14} />
                                            แก้ไข
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                onDelete(executive)
                                            }
                                            className={deleteButtonClass}
                                        >
                                            <IconDelete size={14} />
                                            ลบ
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="space-y-3 md:hidden">
                {rows.length > 0 ? (
                    rows.map((executive) => (
                        <article
                            key={executive.id}
                            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                        >
                            <div className="flex items-start gap-3">
                                <div
                                    className="
                                        flex h-14 w-14 shrink-0 items-center
                                        justify-center rounded-2xl bg-indigo-50
                                        text-indigo-600
                                    "
                                >
                                    <IconExecutive size={26} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="truncate text-base font-bold text-slate-800">
                                                {executive.full_name || "-"}
                                            </h3>

                                            <p className="mt-0.5 text-xs font-semibold text-slate-500">
                                                {executive.citizen_id
                                                    ? `เลขบัตร ${executive.citizen_id}`
                                                    : "ไม่ระบุเลขบัตร"}
                                            </p>
                                        </div>

                                        <ActiveBadge
                                            isActive={executive.is_active}
                                        />
                                    </div>

                                    <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                                        <IconPosition
                                            size={14}
                                            className="mt-0.5 shrink-0"
                                        />
                                        <span className="line-clamp-2">
                                            {executive.position?.name_th ||
                                                "ไม่ระบุตำแหน่ง"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                <InfoLine
                                    icon={<IconDivision size={14} />}
                                    label="ฝ่าย"
                                    value={
                                        executive.division?.name_th ||
                                        "ดูแลทุกฝ่าย"
                                    }
                                />

                                <InfoLine
                                    icon={<IconPhone size={14} />}
                                    label="โทร"
                                    value={executive.phone}
                                />

                                <InfoLine
                                    icon={<IconMail size={14} />}
                                    label="อีเมล"
                                    value={executive.email}
                                />

                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-slate-500">
                                        บัญชีผู้ใช้
                                    </span>
                                    <UserBadge
                                        hasUser={Boolean(
                                            executive.user_id || executive.user
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => onEdit(executive)}
                                    className={`${editButtonClass} justify-center`}
                                >
                                    <IconEdit size={14} />
                                    แก้ไข
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onDelete(executive)}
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
                        ไม่พบข้อมูลผู้บริหาร
                    </div>
                )}
            </div>

            <AdminPagination links={executives?.links} />

            {/* {executives?.links && (
                <div className="mt-4 flex flex-wrap gap-2">
                    {executives.links.map((link, index) => (
                        <button
                            key={index}
                            disabled={!link.url}
                            onClick={() =>
                                link.url && window.location.assign(link.url)
                            }
                            dangerouslySetInnerHTML={{ __html: link.label }}
                            className={`rounded-lg px-3 py-1 text-sm ${
                                link.active
                                    ? "bg-blue-600 text-white"
                                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            } ${
                                !link.url
                                    ? "cursor-not-allowed opacity-40"
                                    : ""
                            }`}
                        />
                    ))}
                </div>
            )} */}
        </div>
    );
}

const editButtonClass =
    "inline-flex items-center gap-1 rounded-lg bg-yellow-400 px-3 py-2 text-xs font-semibold text-slate-900 hover:bg-yellow-500";

const deleteButtonClass =
    "inline-flex items-center gap-1 rounded-lg bg-red-500 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600";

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
                    : "bg-amber-100 text-amber-700"
            }`}
        >
            {hasUser ? "มีบัญชี" : "ยังไม่มีบัญชี"}
        </span>
    );
}