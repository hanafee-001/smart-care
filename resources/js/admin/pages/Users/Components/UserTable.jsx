import { Link } from "@inertiajs/react";
import AdminPagination from "@/admin/Components/AdminPagination";

import {
    Edit as IconEdit,
    Trash2 as IconTrash2,
    UserRound as IconUser,
    ShieldCheck as IconRole,
    Mail as IconMail,
    AtSign as IconUsername,
    Link2 as IconLink,
    Lock as IconLock,
    IdCard as IconId,
} from "lucide-react";

import {
    editButtonClass,
    deleteButtonClass,
} from "@/admin/utils/actionButtonClasses";

function hasProgrammerRole(user) {
    return user.roles?.some((role) => role.name === "programmer");
}

export default function UserTable({
    users,
    canManageProgrammer,
    onEdit,
    onAccess,
    onDelete,
}) {
    const userItems = users?.data || [];

    return (
        <div className="mt-6">
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="border-b bg-slate-50 text-left text-sm text-slate-600">
                            <th className="px-3 py-3">ผู้ใช้งาน</th>
                            <th className="px-3 py-3">Username / Email</th>
                            <th className="px-3 py-3">Role</th>
                            <th className="px-3 py-3">
                                เชื่อมกับข้อมูลบุคคล
                            </th>
                            <th className="px-3 py-3 text-right">จัดการ</th>
                        </tr>
                    </thead>

                    <tbody>
                        {userItems.length === 0 && (
                            <tr>
                                <td
                                    colSpan="5"
                                    className="px-3 py-8 text-center text-sm text-slate-500"
                                >
                                    ไม่พบข้อมูลผู้ใช้งาน
                                </td>
                            </tr>
                        )}

                        {userItems.map((user) => {
                            const isProgrammer = hasProgrammerRole(user);
                            const locked =
                                isProgrammer && !canManageProgrammer;

                            return (
                                <tr
                                    key={user.id}
                                    className="border-b text-sm hover:bg-slate-50"
                                >
                                    <td className="px-3 py-3">
                                        <div className="font-semibold text-slate-800">
                                            {user.name || "-"}
                                        </div>

                                        <div className="text-xs text-slate-400">
                                            ID: {user.id}
                                        </div>
                                    </td>

                                    <td className="px-3 py-3">
                                        <div className="font-medium text-slate-700">
                                            {user.username || "-"}
                                        </div>

                                        <div className="text-xs text-slate-400">
                                            {user.email || "-"}
                                        </div>
                                    </td>

                                    <td className="px-3 py-3">
                                        <RoleBadges roles={user.roles} />
                                    </td>

                                    <td className="px-3 py-3">
                                        <ProfileBadges user={user} />
                                    </td>

                                    <td className="px-3 py-3">
                                        <div className="flex flex-wrap justify-end gap-2">
                                            {onAccess && <button type="button" onClick={() => onAccess(user)} className="inline-flex items-center justify-center gap-1 rounded-lg border border-blue-200 px-3 py-2 text-sm text-blue-700 hover:bg-blue-50"><IconRole size={14} /> จัดการสิทธิ์</button>}
                                            <button
                                                type="button"
                                                onClick={() => onEdit(user)}
                                                disabled={locked}
                                                className={`${editButtonClass} disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400`}
                                            >
                                                <IconEdit size={14} />
                                                แก้ไข
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => onDelete(user)}
                                                disabled={locked}
                                                className={`${deleteButtonClass} disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400`}
                                            >
                                                <IconTrash2 size={14} />
                                                ลบ
                                            </button>
                                        </div>

                                        {locked && (
                                            <div className="mt-1 text-right text-xs text-slate-400">
                                                admin ไม่สามารถจัดการ programmer
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card List */}
            <div className="space-y-3 md:hidden">
                {userItems.length > 0 ? (
                    userItems.map((user) => {
                        const isProgrammer = hasProgrammerRole(user);
                        const locked =
                            isProgrammer && !canManageProgrammer;

                        return (
                            <article
                                key={user.id}
                                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                            >
                                <div className="flex items-start gap-3">
                                    <div
                                        className="
                                            flex h-14 w-14 shrink-0 items-center
                                            justify-center rounded-2xl bg-sky-50
                                            text-sky-600
                                        "
                                    >
                                        <IconUser size={26} />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <h3 className="truncate text-base font-bold text-slate-800">
                                                    {user.name || "-"}
                                                </h3>

                                                <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
                                                    <IconId size={13} />
                                                    <span>ID: {user.id}</span>
                                                </p>
                                            </div>

                                            {locked && (
                                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
                                                    <IconLock size={12} />
                                                    ล็อก
                                                </span>
                                            )}
                                        </div>

                                        <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                                            <IconUsername
                                                size={14}
                                                className="mt-0.5 shrink-0"
                                            />
                                            <span className="truncate">
                                                {user.username || "-"}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                    <InfoLine
                                        icon={<IconMail size={14} />}
                                        label="Email"
                                        value={user.email}
                                    />

                                    <div className="space-y-1">
                                        <div className="flex items-center gap-1.5 font-semibold text-slate-500">
                                            <IconRole size={14} />
                                            <span>Role</span>
                                        </div>

                                        <RoleBadges roles={user.roles} />
                                    </div>

                                    <div className="space-y-1">
                                        <div className="flex items-center gap-1.5 font-semibold text-slate-500">
                                            <IconLink size={14} />
                                            <span>ข้อมูลบุคคล</span>
                                        </div>

                                        <ProfileBadges user={user} />
                                    </div>
                                </div>

                                <div className="mt-3 grid grid-cols-2 gap-2">
                                    {onAccess && <button type="button" onClick={() => onAccess(user)} className="inline-flex items-center justify-center gap-1 rounded-lg border border-blue-200 px-3 py-2 text-sm text-blue-700 hover:bg-blue-50"><IconRole size={14} /> จัดการสิทธิ์</button>}
                                            <button
                                        type="button"
                                        onClick={() => onEdit(user)}
                                        disabled={locked}
                                        className={`${editButtonClass} justify-center disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400`}
                                    >
                                        <IconEdit size={14} />
                                        แก้ไข
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => onDelete(user)}
                                        disabled={locked}
                                        className={`${deleteButtonClass} justify-center disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400`}
                                    >
                                        <IconTrash2 size={14} />
                                        ลบ
                                    </button>
                                </div>

                                {locked && (
                                    <div className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-center text-xs text-slate-500">
                                        admin ไม่สามารถจัดการ programmer
                                    </div>
                                )}
                            </article>
                        );
                    })
                ) : (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                        ไม่พบข้อมูลผู้ใช้งาน
                    </div>
                )}
            </div>

            <AdminPagination links={users?.links} />

            {/* {users?.links && (
                <div className="mt-4 flex flex-wrap gap-2">
                    {users.links.map((link, index) => (
                        <Link
                            key={index}
                            href={link.url || "#"}
                            preserveScroll
                            className={`rounded-lg px-3 py-1.5 text-sm ${
                                link.active
                                    ? "bg-blue-600 text-white"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            } ${
                                !link.url
                                    ? "pointer-events-none opacity-50"
                                    : ""
                            }`}
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    ))}
                </div>
            )} */}
        </div>
    );
}

function RoleBadges({ roles = [] }) {
    if (!roles?.length) {
        return (
            <span className="text-xs text-slate-400">
                ยังไม่มี role
            </span>
        );
    }

    return (
        <div className="flex flex-wrap gap-1">
            {roles.map((role) => (
                <span
                    key={role.id || role.name}
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        role.name === "programmer"
                            ? "bg-purple-100 text-purple-700"
                            : "bg-blue-50 text-blue-700"
                    }`}
                >
                    {role.display_name_th || role.name}
                </span>
            ))}
        </div>
    );
}

function ProfileBadges({ user }) {
    const hasAnyProfile =
        Boolean(user.teacher) ||
        Boolean(user.executive) ||
        Boolean(user.guardian);

    return (
        <div className="flex flex-wrap gap-1">
            {user.teacher && (
                <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">
                    ครู
                </span>
            )}

            {user.executive && (
                <span className="rounded-full bg-indigo-100 px-2 py-1 text-xs font-semibold text-indigo-700">
                    ผู้บริหาร
                </span>
            )}

            {user.guardian && (
                <span className="rounded-full bg-orange-100 px-2 py-1 text-xs font-semibold text-orange-700">
                    ผู้ปกครอง
                </span>
            )}

            {!hasAnyProfile && (
                <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-500">
                    ยังไม่ผูกข้อมูล
                </span>
            )}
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