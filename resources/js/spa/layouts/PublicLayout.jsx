import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Bot, Home, Info, LogIn, Mail, Menu, X } from "lucide-react";

const LOGO = "/images/yvc.png";

export default function PublicLayout() {
    const location = useLocation();
    const isLoginPage = location.pathname === "/login";
    const [isOpen, setIsOpen] = useState(false);

    const navItems = [
        {
            label: "หน้าหลัก",
            href: "/",
            icon: Home,
            active: location.pathname === "/",
        },
        // {
        //     label: "เกี่ยวกับระบบ",
        //     href: "/#features",
        //     icon: Info,
        //     active: false,
        // },
        {
            label: "ผู้ช่วยอัจฉริยะ",
            href: "/robot/kiosk",
            icon: Bot,
            external: true,
            active: false,
        },
        {
            label: "ติดต่อเรา",
            href: "/contact",
            icon: Mail,
            active: location.pathname === "/contact",
        },
    ];

    const closeMenu = () => setIsOpen(false);

    return (
        <div className="min-h-screen bg-[#f7f3ff] font-sans text-slate-700 antialiased">
            <header className="fixed left-0 right-0 top-0 z-50 px-4 pt-4">
                <div className="mx-auto max-w-7xl rounded-[1.75rem] border border-white/70 bg-white/90 shadow-xl shadow-violet-100/80 backdrop-blur-xl">
                    <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-5">
                        <Link
                            to="/"
                            onClick={closeMenu}
                            className="flex min-w-0 items-center gap-3"
                        >
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-violet-100 md:h-14 md:w-14">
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
                                <h1 className="truncate text-xl font-black tracking-tight text-violet-700 md:text-2xl">
                                    Smart Care
                                </h1>
                                <p className="line-clamp-2 text-xs font-medium text-slate-500 md:text-sm">
                                    Yala Vocational College
                                </p>
                            </div>
                        </Link>

                        <nav className="hidden items-center gap-8 lg:flex">
                            {navItems.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <Link
                                        key={item.label}
                                        to={item.href}
                                        reloadDocument={item.external === true}
                                        className={`relative inline-flex items-center gap-2 px-1 py-3 text-base font-bold transition ${
                                            item.active
                                                ? "text-violet-700"
                                                : "text-slate-700 hover:text-violet-700"
                                        }`}
                                    >
                                        <Icon size={20} />
                                        {item.label}

                                        {item.active && (
                                            <span className="absolute -bottom-3 left-0 right-0 mx-auto h-1 w-full rounded-full bg-violet-600" />
                                        )}
                                    </Link>
                                );
                            })}
                        </nav>

                        <div className="hidden lg:block">
                            {isLoginPage ? (
                                <Link
                                    to="/"
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-violet-200 bg-white px-6 py-3 text-base font-bold text-violet-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-violet-50"
                                >
                                    <Home size={20} />
                                    หน้าหลัก
                                </Link>
                            ) : (
                                <Link
                                    to="/login"
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-600 px-7 py-3 text-base font-bold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-700"
                                >
                                    <LogIn size={20} />
                                    เข้าสู่ระบบ
                                </Link>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => setIsOpen((prev) => !prev)}
                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 transition hover:bg-violet-200 lg:hidden"
                            aria-label="เปิดเมนู"
                        >
                            {isOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>

                    {isOpen && (
                        <div className="border-t border-violet-100 px-4 pb-4 pt-2 lg:hidden">
                            <div className="space-y-2">
                                {navItems.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <Link
                                            key={item.label}
                                            to={item.href}
                                            reloadDocument={item.external === true}
                                            onClick={closeMenu}
                                            className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition ${
                                                item.active
                                                    ? "bg-violet-100 text-violet-700"
                                                    : "text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                                            }`}
                                        >
                                            <Icon size={19} />
                                            {item.label}
                                        </Link>
                                    );
                                })}

                                {isLoginPage ? (
                                    <Link
                                        to="/"
                                        onClick={closeMenu}
                                        className="mt-3 flex items-center justify-center rounded-2xl border border-violet-200 bg-white px-4 py-3 text-sm font-bold text-violet-700"
                                    >
                                        หน้าหลัก
                                    </Link>
                                ) : (
                                    <Link
                                        to="/login"
                                        onClick={closeMenu}
                                        className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-violet-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-violet-200"
                                    >
                                        <LogIn size={19} />
                                        เข้าสู่ระบบ
                                    </Link>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </header>

            <main>
                <Outlet />
            </main>

            <footer className="relative mt-16 border-t border-violet-100 bg-white/70 backdrop-blur">
                <div className="mx-auto max-w-7xl px-6 py-10 lg:px-8">
                    <div className="flex flex-col items-center justify-between gap-6 text-center lg:flex-row lg:text-left">
                        <div>
                            <div className="flex items-center justify-center gap-3 text-center sm:justify-start sm:text-left">
                                <img
                                    src="/app-icons/favicon-48x48.png"
                                    alt="YVC Smart Care"
                                    className="h-12 w-12 shrink-0 rounded-xl object-cover shadow-sm ring-1 ring-violet-100"
                                />

                                <div>
                                    <h3 className="text-lg font-black text-violet-700">
                                        Smart Care
                                    </h3>

                                    <p className="text-sm font-medium text-slate-500">
                                        Yala Vocational College
                                    </p>
                                </div>
                            </div>



                            <p className="mt-3 max-w-md text-sm leading-7 text-slate-500">
                                ระบบดูแลผู้เรียนอาชีวศึกษา สำหรับเชื่อมโยงข้อมูล
                                การเข้าเรียน ครูที่ปรึกษา ผู้ปกครอง และผู้บริหาร
                                เพื่อการดูแลผู้เรียนอย่างเป็นระบบ
                            </p>
                        </div>

                        <div className="space-y-2 text-sm text-slate-500">
                            <p className="font-semibold text-slate-700">
                                วิทยาลัยอาชีวศึกษายะลา
                            </p>

                            <p>Yala Vocational College</p>

                            <p>โทรศัพท์: 073-274803</p>

                            <p>เว็บไซต์: www.yvc.ac.th</p>
                        </div>
                    </div>

                    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-center">
                        <p className="text-xs font-semibold text-slate-500">
                             Copyright © {new Date().getFullYear()} Smart Care — Yala Vocational College
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                            Developed by Raphatthorn Chumkaew
                        </p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
