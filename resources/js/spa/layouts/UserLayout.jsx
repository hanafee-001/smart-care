import { useState } from "react";
import { Outlet, useLocation, Link } from "react-router-dom";
import { Menu as MenuIcon } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import Sidebar from "../components/user/Sidebar";
import ProfileMenu from "../components/user/ProfileMenu";
import NotificationBell from "../components/user/NotificationBell";

import PwaInstallBanner from "../components/PwaInstallBanner";

export default function UserLayout() {
    const { user } = useAuth();
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const permissions = user?.permissions || [];

    const pageTitleMap = {
        "/dashboard": "แดชบอร์ด",
        "/care": "ข้อมูลการดูแลผู้เรียน",
        "/attendance": "การเข้าเรียน",
        "/profile": "ข้อมูลส่วนตัว",
        "/change-password": "เปลี่ยนรหัสผ่าน",
        "/notifications": "การแจ้งเตือน",

        "/teaching-supervision": "ข้อมูลรับการนิเทศ",
        "/teaching-supervision/evaluations": "งานประเมินการนิเทศ",

        "/teacher/attendance": "เช็คชื่อเข้าเรียน",
        "/teacher/class-schedules": "ตารางสอนของฉัน",
        "/teacher/enrollments": "จัดการลงทะเบียนเรียน",
        "/teacher/students": "ข้อมูลผู้เรียน",
        "/teacher/advisor-attendance": "ติดตามการเข้าเรียน",

        "/guardian/attendance": "การเข้าเรียนของบุตรหลาน",

        "/help/contact": "ติดต่อเรา",
        "/help/about": "เกี่ยวกับระบบ",
    };

    const resolvePageTitle = (pathname) => {
        if (pageTitleMap[pathname]) {
            return pageTitleMap[pathname];
        }

        const matchedPath = Object.keys(pageTitleMap)
            .filter((path) => pathname.startsWith(`${path}/`))
            .sort((a, b) => b.length - a.length)[0];

        return matchedPath ? pageTitleMap[matchedPath] : "Smart Care";
    };

    const pageTitle = resolvePageTitle(location.pathname);

    const closeSidebar = () => setSidebarOpen(false);
    const toggleSidebar = () => setSidebarOpen((prev) => !prev);

    return (
        <div className="relative min-h-screen overflow-hidden bg-[#f7f3ff] font-sans text-slate-700 antialiased">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-br from-violet-600 via-fuchsia-500 to-indigo-500" />
            <div className="pointer-events-none absolute left-1/2 top-28 h-72 w-72 -translate-x-1/2 rounded-full bg-white/20 blur-3xl" />
            <div className="pointer-events-none absolute -right-28 top-64 h-96 w-96 rounded-full bg-violet-200/50 blur-3xl" />

            {sidebarOpen && (
                <button
                    type="button"
                    aria-label="ปิดเมนู"
                    className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-sm xl:hidden"
                    onClick={closeSidebar}
                />
            )}

            <Sidebar
                user={user}
                permissions={permissions}
                sidebarOpen={sidebarOpen}
                closeSidebar={closeSidebar}
            />

            <main className="relative z-10 min-h-screen xl:ml-80">
                <header className="relative z-[100] px-4 pt-4 sm:px-6">
                    <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-[1.75rem] border border-white/50 bg-white/15 px-4 py-3 text-white shadow-xl shadow-violet-950/10 backdrop-blur-xl sm:px-5">
                        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                            <Link
                                to="/dashboard"
                                aria-label="กลับไปหน้าแดชบอร์ด"
                                className="shrink-0 rounded-2xl transition-all duration-150 hover:scale-105 active:scale-95 active:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-violet-600"
                            >
                                <img
                                    src="/app-icons/icon-96x96.png"
                                    alt="YVC Smart Care"
                                    className="h-12 w-12 rounded-2xl object-cover shadow-lg shadow-violet-950/20 ring-1 ring-white/30 sm:h-14 sm:w-14"
                                />
                            </Link>

                            <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-white/70 sm:text-sm">
                                    Smart Care / {pageTitle}
                                </p>
                                <h1 className="truncate text-lg font-black sm:text-2xl">
                                    {pageTitle}
                                </h1>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3">
                            <NotificationBell />

                            <ProfileMenu />

                            <button
                                type="button"
                                onClick={toggleSidebar}
                                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-white transition hover:bg-white/25 xl:hidden"
                                aria-label="เปิดเมนู"
                            >
                                <MenuIcon size={24} />
                            </button>
                        </div>
                    </div>
                </header>

                <section className="relative z-10 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
                    <Outlet />

                    <footer className="pb-6 pt-4">
                        <div className="flex flex-col items-center gap-4 rounded-3xl border border-violet-100/80 bg-white/60 px-5 py-4 text-center shadow-sm shadow-violet-950/5 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:text-left">
                            <div className="flex flex-col items-center justify-center gap-2 sm:flex-row sm:justify-start sm:gap-3">
                                <img
                                    src="/app-icons/favicon-48x48.png"
                                    alt="YVC Smart Care"
                                    className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-sm ring-1 ring-violet-100 sm:h-9 sm:w-9"
                                />

                                <div>
                                    <p className="text-sm font-bold text-slate-600">
                                        Smart Care
                                    </p>
                                    <p className="mt-0.5 text-xs font-medium text-slate-400">
                                        ระบบดูแลช่วยเหลือผู้เรียน
                                        วิทยาลัยอาชีวศึกษายะลา
                                    </p>
                                </div>
                            </div>

                            <div className="text-center sm:text-right">
                                <p className="text-xs font-semibold text-slate-500">
                                    © {new Date().getFullYear()} Yala Vocational
                                    College
                                </p>
                                <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                                    Developed by Raphatthorn Chumkaew
                                </p>
                            </div>
                        </div>
                    </footer>
                </section>
            </main>

            <PwaInstallBanner />
        </div>
    );
}
