import { useEffect, useMemo, useRef, useState } from "react";
import { Link, usePage } from "@inertiajs/react";
import { adminSidebarMenu } from "@/admin/config/adminSidebarMenu";
import usePermission from "@/admin/hooks/usePermission";
import { 
    UserCircle, 
    LockKeyhole, 
    LogOut, 
    House, 
    X as CloseIcon,
} from "lucide-react";

export default function AdminLayout({ children, title = "Admin Dashboard" }) {
    const { props, url } = usePage();
    const authUser = props?.auth?.user || null;

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const profileRef = useRef(null);

    const userName = authUser?.name || "Admin";
    const userEmail = authUser?.email || "";
    const roleNameTh = authUser?.role_name_th || "";
    const userAccountText = authUser?.email ? authUser.email : authUser?.username ? `@${authUser.username}` : "";

    const profileImage =
        authUser?.profile_image ||
        authUser?.avatar ||
        authUser?.avatar_url ||
        null;

    const firstLetter = userName.charAt(0).toUpperCase();

    const roleLabels =
        Array.isArray(authUser?.roles_detail) && authUser.roles_detail.length > 0
            ? authUser.roles_detail.map((role) => role.display_name_th || role.name)
            : authUser?.role_name_th
            ? [authUser.role_name_th]
            : authUser?.role_name
            ? [authUser.role_name]
            : Array.isArray(authUser?.roles) && authUser.roles.length > 0
            ? authUser.roles
            : ["ผู้ใช้งาน"];

    const roleText = roleLabels.join(", ");

    const { can } = usePermission();
    const isSystemAdmin = (authUser?.roles || []).some((role) => ["programmer", "admin"].includes(role));
    const menuGroups = useMemo(() => {
        return adminSidebarMenu
            .map((group) => ({
                ...group,
                items: group.items.filter((item) => can(item.permission) && (isSystemAdmin || /^\/admin\/(robot|teaching-supervision)(\/|$)/.test(item.href))),
            }))
            .filter((group) => group.items.length > 0);
    }, [can, isSystemAdmin]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (
                profileRef.current &&
                !profileRef.current.contains(event.target)
            ) {
                setProfileOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const closeSidebar = () => setSidebarOpen(false);
    const toggleSidebar = () => setSidebarOpen((prev) => !prev);
    const toggleProfile = () => setProfileOpen((prev) => !prev);

    const handleLogout = () => {
        const form = document.createElement("form");
        form.method = "POST";
        form.action = "/logout";

        const csrf = document.querySelector('meta[name="csrf-token"]');

        if (csrf) {
            const input = document.createElement("input");
            input.type = "hidden";
            input.name = "_token";
            input.value = csrf.getAttribute("content");
            form.appendChild(input);
        }

        document.body.appendChild(form);
        form.submit();
    };

    // const handleLogout = () => {
    //     router.post("/logout", {}, {
    //         onSuccess: () => {
    //             window.location.href = "/login";
    //         },
    //     });
    // };

    const isActive = (href) => {
        if (href === "/admin/dashboard") {
            return url === "/admin/dashboard";
        }
        return url.startsWith(href);
    };

    return (
        <div className="min-h-screen bg-gray-50 font-sans text-slate-500">
            <div className="absolute left-0 top-0 h-72 w-full bg-blue-500" />

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-[900] bg-black/40 xl:hidden"
                    onClick={closeSidebar}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`
                    fixed inset-y-0 left-0 z-[1000] my-4 ml-4 flex w-64 flex-col overflow-hidden rounded-2xl bg-white shadow-xl
                    transform transition-transform duration-300 ease-in-out
                    ${sidebarOpen ? "translate-x-0" : "-translate-x-[120%]"}
                    xl:translate-x-0 xl:ml-6
                `}
            >
                <div className="flex items-center justify-between px-6 py-6">
                    <a
                        href={isSystemAdmin && can("dashboard.view") ? "/admin/dashboard" : menuGroups[0]?.items[0]?.href || "/dashboard"}
                        className="text-sm font-semibold text-slate-700"
                    >
                        Smart Care Admin
                    </a>

                    <button
                        type="button"
                        onClick={closeSidebar}
                        className="relative z-[1010] inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 xl:hidden"
                        aria-label="ปิดเมนู"
                    >
                        <CloseIcon size={22} />
                    </button>
                </div>

                <hr className="mx-4" />

                <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
                    {menuGroups.map((group) => (
                        <div key={group.title} className="mb-4">
                            <h6 className="px-4 py-2 text-xs font-bold uppercase text-slate-400">
                                {group.title}
                            </h6>

                            <ul className="flex flex-col gap-1">
                                {group.items.map((item) => {
                                    const active = isActive(item.href);
                                    const Icon = item.icon;

                                    return (
                                        <li key={item.href}>
                                            <Link
                                                href={item.href}
                                                onClick={closeSidebar}
                                                className={`my-0 mx-2 flex items-center whitespace-nowrap rounded-lg px-4 py-2.5 text-sm transition-colors ${
                                                    active
                                                        ? "bg-blue-100 font-semibold text-slate-700"
                                                        : "text-slate-600 hover:bg-slate-100"
                                                }`}
                                            >
                                                <div className="mr-2 flex h-8 w-8 items-center justify-center rounded-lg">
                                                    {/* <i className={`${item.icon} ${item.color}`} /> */}
                                                    <Icon
                                                        size={18}
                                                        className={item.color}
                                                    />
                                                </div>
                                                <span>{item.label}</span>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </div>

                <div className="border-t border-slate-100 bg-white px-4 py-4">
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center justify-center gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                    >
                        <LogOut size={18} className="text-red-500" />
                        <span>ออกจากระบบ</span>
                    </button>
                </div>

                {/* <div className="mt-4 px-4 py-4">
                    <div className="rounded-2xl bg-gray-50 p-4 text-center">
                        <h6 className="font-semibold text-slate-700">
                            Admin Panel
                        </h6>
                        <p className="mt-1 text-xs text-slate-500">
                            Manage academic data and system settings
                        </p>

                        <Link
                            href="/admin/dashboard"
                            className="mt-4 inline-block w-full rounded-lg bg-slate-700 px-4 py-2 text-sm font-bold text-white shadow hover:opacity-90"
                        >
                            Dashboard
                        </Link>
                    </div>
                </div> */}
            </aside>

            {/* Main */}
            <main className="relative min-h-screen xl:ml-72 rounded-xl flex flex-col">
                {/* Topbar */}
                <nav className="relative z-[100] mx-4 flex items-center justify-between px-4 py-3 sm:mx-6">
                    <div>
                        <p className="text-sm text-white/70">Admin / {title}</p>
                        <h6 className="mb-0 font-bold text-white">{title}</h6>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-4">
                        {/* <div className="hidden md:block">
                            <input
                                type="text"
                                placeholder="ค้นหา..."
                                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none"
                            />
                        </div> */}

                        {/* Profile Menu */}
                        <div className="relative z-[200]" ref={profileRef}>
                            <button
                                type="button"
                                onClick={toggleProfile}
                                className="flex items-center gap-3 rounded-xl px-3 py-2 text-white transition hover:bg-white/10"
                            >
                                {profileImage ? (
                                    <img
                                        src={profileImage}
                                        alt={userName}
                                        className="h-10 w-10 rounded-full border-2 border-white/70 object-cover"
                                    />
                                ) : (
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/40 bg-white/20 text-sm font-bold text-white">
                                        {firstLetter}
                                    </div>
                                )}

                                <div className="hidden max-w-48 text-left sm:block lg:max-w-56">
                                    <div className="truncate text-sm font-semibold leading-tight text-white">
                                        {userName}
                                    </div>
                                    <div
                                        className="truncate text-xs leading-tight text-white/70"
                                        title={roleText}
                                    >
                                        {roleText}
                                    </div>
                                </div>

                                <svg
                                    className={`hidden h-4 w-4 text-white transition-transform sm:block ${
                                        profileOpen ? "rotate-180" : ""
                                    }`}
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={2}
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M19 9l-7 7-7-7"
                                    />
                                </svg>
                            </button>

                            {profileOpen && (
                                <div className="absolute right-0 z-[9999] mt-2 w-64 overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5">
                                    <div className="border-b border-slate-100 px-4 py-3">
                                        <div className="text-sm font-semibold text-slate-800">
                                            {userName}
                                        </div>
                                        <div className="text-xs text-slate-500">
                                            {userAccountText}
                                        </div>
                                        {/* <div
                                            className="mt-1 max-w-full truncate rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600"
                                            title={roleText}
                                        >
                                            {roleText}
                                        </div> */}
                                    </div>

                                    <div className="py-2">
                                        <a href="/" onClick={() => setProfileOpen(false)}
                                            className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                                        >
                                            <House size={18} className="text-slate-500" />
                                            <span>หน้าแรก</span>
                                        </a>

                                        <Link
                                            href="/admin/profile"
                                            onClick={() =>
                                                setProfileOpen(false)
                                            }
                                            className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                                        >
                                            <UserCircle
                                                size={18}
                                                className="text-slate-500"
                                            />

                                            <span>ดูโปรไฟล์</span>
                                        </Link>

                                        <Link
                                            href="/admin/change-password"
                                            onClick={() =>
                                                setProfileOpen(false)
                                            }
                                            className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                                        >
                                            <LockKeyhole
                                                size={18}
                                                className="text-slate-500"
                                            />

                                            <span>เปลี่ยนรหัสผ่าน</span>
                                        </Link>

                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm text-red-600 transition hover:bg-red-50"
                                        >
                                            <LogOut
                                                size={18}
                                                className="text-red-500"
                                            />

                                            <span>ออกจากระบบ</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Mobile toggle */}
                        <button
                            type="button"
                            onClick={toggleSidebar}
                            className="inline-flex items-center justify-center rounded-lg p-2 text-white hover:bg-white/10 xl:hidden"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-6 w-6"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M4 6h16M4 12h16M4 18h16"
                                />
                            </svg>
                        </button>
                    </div>
                </nav>

                {/* Page Content */}
                <div className="flex-1 w-full px-4 py-6 mx-auto sm:px-6">
                    {children}
                </div>

                {/* Footer */}
                <footer className="px-4 pb-4 text-center text-sm text-slate-500 sm:px-6 sm:text-left">
                    © {new Date().getFullYear()} Smart Care Admin
                </footer>
            </main>
        </div>
    );
}
