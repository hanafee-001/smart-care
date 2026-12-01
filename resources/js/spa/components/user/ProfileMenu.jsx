import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
    ChevronDown,
    LogOut as LogoutIcon,
    LockKeyhole as PasswordIcon,
    ShieldCheck as AdminIcon,
    UserCircle as ProfileIcon,
} from "lucide-react";

export default function ProfileMenu() {
    const { user, logout, hasPermission } = useAuth();
    const [open, setOpen] = useState(false);
    const menuRef = useRef(null);

    const userName = user?.name || "ผู้ใช้งาน";
    const profileImage = user?.profile_image || user?.avatar || null;
    const firstLetter = userName.charAt(0).toUpperCase();
    
    const roleLabels = Array.isArray(user?.roles_detail) && user.roles_detail.length > 0
        ? user.roles_detail.map((role) => role.display_name_th || role.name)
        : user?.role_name_th
        ? [user.role_name_th]
        : user?.role_name
        ? [user.role_name]
        : Array.isArray(user?.roles) && user.roles.length > 0
        ? user.roles
        : ["Smart Care User"];

    const roleText = roleLabels.join(", ");

    const roles = Array.isArray(user?.roles) ? user.roles : [];
    const canAccessAdmin =
    roles.includes("admin") ||
    roles.includes("programmer") ||
    user?.role_name === "admin" ||
    user?.role_name === "programmer" ||
    hasPermission?.("system.manage");

    useEffect(() => {
        function handleClickOutside(event) {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const handleLogout = async () => {
        try {
            setOpen(false);
            await logout();
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    const Avatar = ({ size = "md" }) => {
        const sizeClass = size === "lg" ? "h-14 w-14 text-lg" : "h-10 w-10 text-sm";

        if (profileImage) {
            return (
                <img
                    src={profileImage}
                    alt={userName}
                    className={`${sizeClass} rounded-full border-2 border-white/80 object-cover shadow-sm`}
                />
            );
        }

        return (
            <div
                className={`${sizeClass} flex items-center justify-center rounded-full border-2 border-white/70 bg-gradient-to-br from-violet-500 to-indigo-500 font-black text-white shadow-sm`}
            >
                {firstLetter}
            </div>
        );
    };

    const menuItemClass =
        "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-violet-50 hover:text-violet-700";

    const accountText = user?.email ? user.email : user?.username ? `@${user.username}` : "";

    return (
        <div className="relative" ref={menuRef}>
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className={`flex items-center gap-3 rounded-2xl border border-white/25 px-2 py-2 text-white transition hover:bg-white/15 ${
                    open ? "bg-white/15 shadow-lg shadow-violet-950/10" : "bg-white/10"
                }`}
            >
                <Avatar />

                <div className="hidden max-w-48 text-left sm:block lg:max-w-56">
                    <div className="truncate text-sm font-black leading-tight text-white">
                        {userName}
                    </div>
                    <div
                        className="truncate text-xs font-medium leading-tight text-white/70"
                        title={roleText}
                    >
                        {roleText}
                    </div>
                    {/* <div className="truncate text-xs font-medium leading-tight text-white/70">
                        {user?.role_name_th || user?.role_name || "Smart Care User"}
                    </div> */}
                </div>

                <ChevronDown
                    size={18}
                    className={`hidden text-white/80 transition-transform sm:block ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>

            {open && (
                <div className="absolute right-0 z-50 mt-3 w-72 overflow-hidden rounded-[1.75rem] border border-white/70 bg-white shadow-2xl shadow-violet-950/15 ring-1 ring-violet-100">
                    <div className="relative overflow-hidden bg-gradient-to-br from-violet-600 via-fuchsia-500 to-indigo-600 px-5 py-2 text-white">
                        <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/15 blur-2xl" />
                        <div className="absolute -bottom-10 left-8 h-24 w-24 rounded-full bg-white/10 blur-2xl" />

                        <div className="relative flex items-center gap-3">
                            <Avatar size="lg" />

                            <div className="min-w-0">
                                <div className="truncate text-base font-black">
                                    {userName}
                                </div>
                                <div className="truncate text-xs font-medium text-white/75">
                                    {accountText}
                                </div>

                                {/* <div
                                    className="mt-2 max-w-full truncate rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold text-white ring-1 ring-white/20"
                                    title={roleText}
                                >
                                    {roleText}
                                </div> */}
                                {/* <div className="mt-2 inline-flex rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold text-white ring-1 ring-white/20">
                                    {user?.role_name_th || user?.role_name || "ผู้ใช้งาน"}
                                </div> */}
                            </div>
                        </div>
                    </div>

                    <div className="p-2">
                        <Link
                            to="/profile"
                            onClick={() => setOpen(false)}
                            className={menuItemClass}
                        >
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50">
                                <ProfileIcon size={18} className="text-violet-600" />
                            </span>
                            <span>ดูโปรไฟล์</span>
                        </Link>

                        <Link
                            to="/change-password"
                            onClick={() => setOpen(false)}
                            className={menuItemClass}
                        >
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50">
                                <PasswordIcon size={18} className="text-sky-600" />
                            </span>
                            <span>เปลี่ยนรหัสผ่าน</span>
                        </Link>

                        {canAccessAdmin && (
                            <>
                                <div className="my-2 border-t border-slate-100" />

                                <a
                                    href="/admin/dashboard"
                                    onClick={() => setOpen(false)}
                                    className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-bold text-indigo-600 transition hover:bg-indigo-50"
                                >
                                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50">
                                        <AdminIcon size={18} className="text-indigo-600" />
                                    </span>
                                    <span>ผู้ดูแลระบบ</span>
                                </a>
                            </>
                        )}

                        <div className="my-2 border-t border-slate-100" />

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-bold text-red-600 transition hover:bg-red-50"
                        >
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50">
                                <LogoutIcon size={18} className="text-red-600" />
                            </span>
                            <span>ออกจากระบบ</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}