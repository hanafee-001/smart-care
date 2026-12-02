import { Link, NavLink } from "react-router-dom";
import { X as CloseIcon, LogOut as LogoutIcon } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { userSidebarMenu } from "../../config/userSidebarMenu";
import useTeachingSupervisionEvaluatorAccess from "../../hooks/useTeachingSupervisionEvaluatorAccess";

const LOGO = "/images/yvc.png";

const ROLE_LABELS = {
    programmer: "โปรแกรมเมอร์ระบบ",
    admin: "ผู้ดูแลระบบ",
    executive: "ผู้บริหาร",
    officer: "เจ้าหน้าที่",
    teacher: "ครู",
    student: "นักเรียน/นักศึกษา",
    guardian: "ผู้ปกครอง",
    parent: "ผู้ปกครอง",
};

function getUserRoleText(user) {
    const roles = Array.isArray(user?.roles) ? user.roles : [];

    const roleLabels = roles
        .map((role) => ROLE_LABELS[role] || role)
        .filter(Boolean);

    const uniqueRoleLabels = [...new Set(roleLabels)];

    if (uniqueRoleLabels.length > 0) {
        return uniqueRoleLabels.join(", ");
    }

    return user?.role_name_th || user?.role_name || "Smart Care User";
}

export default function Sidebar({ user, permissions = [], sidebarOpen, closeSidebar }) {
    const { logout } = useAuth();

    const canRequestEvaluatorAccess = permissions.includes(
        "teaching-supervision.view-assigned"
    );

    const { hasActiveMembership: hasTeachingSupervisionEvaluatorAccess } =
        useTeachingSupervisionEvaluatorAccess({
            userId: user?.id,
            enabled: canRequestEvaluatorAccess,
        });

    const handleLogout = async () => {
        try {
            closeSidebar?.();
            await logout();
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    const canShowMenu = (item) => {
        const hasPermission =
            !item.permission || permissions.includes(item.permission);

        if (!hasPermission) {
            return false;
        }

        if (item.requiresTeachingSupervisionEvaluator) {
            return hasTeachingSupervisionEvaluatorAccess;
        }

        return true;
    };

    const visibleMenuGroups = userSidebarMenu
        .map((group) => ({
            ...group,
            items: group.items.filter(canShowMenu),
        }))
        .filter((group) => group.items.length > 0);

    const menuClass = ({ isActive }) =>
        `group mx-3 flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-bold transition ${
            isActive
                ? "bg-violet-100 text-violet-700 shadow-sm"
                : "text-slate-600 hover:bg-violet-50 hover:text-violet-700"
        }`;

    const externalMenuClass =
        "group mx-3 flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-bold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700";

    return (
        <aside
            className={`fixed inset-y-0 left-0 z-50 my-4 ml-4 flex w-72 flex-col overflow-hidden rounded-[2rem] border border-white/70 bg-white/90 shadow-2xl shadow-violet-950/10 backdrop-blur-xl transition-transform duration-300 ease-in-out ${
                sidebarOpen ? "translate-x-0" : "-translate-x-[120%]"
            } xl:ml-6 xl:translate-x-0`}
        >
            <div className="flex items-center justify-between gap-3 px-5 py-5">
                <Link
                    to="/dashboard"
                    onClick={closeSidebar}
                    className="flex min-w-0 items-center gap-3"
                >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-violet-100">
                        <img
                            src={LOGO}
                            alt="Smart Care Logo"
                            className="h-full w-full object-contain"
                            onError={(e) => {
                                e.currentTarget.style.display = "none";
                            }}
                        />
                    </div>

                    <div className="min-w-0 leading-tight">
                        <h1 className="truncate text-xl font-black tracking-tight text-violet-700">
                            Smart Care
                        </h1>
                        <p className="truncate text-sm font-medium text-slate-500">
                            ระบบดูแลผู้เรียน
                        </p>
                    </div>
                </Link>

                <button
                    type="button"
                    onClick={closeSidebar}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-700 transition hover:bg-violet-100 xl:hidden"
                    aria-label="ปิดเมนู"
                >
                    <CloseIcon size={22} />
                </button>
            </div>

            <div className="mx-5 rounded-3xl bg-gradient-to-br from-violet-600 to-indigo-600 p-4 text-white shadow-lg shadow-violet-200">
                <p className="text-xs font-semibold text-white/70">
                    เข้าสู่ระบบโดย
                </p>
                <h2 className="mt-1 line-clamp-1 text-white font-black">
                    {user?.name || "ผู้ใช้งาน"}
                </h2>
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-white/75">
                    {getUserRoleText(user)}
                </p>
            </div>

            <nav className="mt-5 flex-1 overflow-y-auto px-1 pb-4">
                {/* <p className="px-6 pb-2 text-xs font-black uppercase tracking-wider text-slate-400">
                    เมนูหลัก
                </p> */}

                <ul className="space-y-1">
                    {visibleMenuGroups.map((group, groupIndex) => (
                        <div key={group.key}>
                            {group.label && (
                                <>
                                    {groupIndex > 0 && (
                                        <div className="mx-6 mb-3 border-t border-violet-100" />
                                    )}

                                    <p className="px-6 pb-2 text-xs font-black uppercase tracking-wider text-slate-400">
                                        {group.label}
                                    </p>
                                </>
                            )}

                            <div className="space-y-1">
                                {group.items.map((item) => {
                                    const Icon = item.icon;

                                    if (item.external) {
                                        return (
                                            <li key={item.href} className="pt-2">
                                                <div className="mx-6 mb-2 border-t border-violet-100" />

                                                <a
                                                    href={item.href}
                                                    onClick={closeSidebar}
                                                    className={externalMenuClass}
                                                >
                                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-100 transition group-hover:ring-indigo-100">
                                                        <Icon size={20} className={item.color} />
                                                    </span>
                                                    <span className="min-w-0 truncate">
                                                        {item.label}
                                                    </span>
                                                </a>
                                            </li>
                                        );
                                    }

                                    return (
                                        <li key={item.href}>
                                            <NavLink
                                                to={item.href}
                                                className={menuClass}
                                                onClick={closeSidebar}
                                            >
                                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-100 transition group-hover:ring-violet-100">
                                                    <Icon size={20} className={item.color} />
                                                </span>
                                                <span className="min-w-0 truncate">
                                                    {item.label}
                                                </span>
                                            </NavLink>
                                        </li>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </ul>
            </nav>

            <div className="border-t border-violet-100 px-5 py-4">
                <button
                    type="button"
                    onClick={handleLogout}
                    className="mb-2 flex w-full items-center gap-3 rounded-2xl px-3 py-1 text-left text-sm font-bold text-red-600 transition hover:bg-red-50"
                >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-red-50">
                        <LogoutIcon size={18} className="text-red-600" />
                    </span>

                    <span className="min-w-0 truncate">ออกจากระบบ</span>
                </button>

                <p className="text-xs leading-6 text-slate-400">
                    Smart Care — Yala Vocational College
                </p>
            </div>
        </aside>
    );
}