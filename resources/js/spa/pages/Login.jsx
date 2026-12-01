import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    CheckCircle2,
    HeartHandshake,
    LockKeyhole,
    LogIn as IconLogIn,
    UserRound,
    ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const ASSET = "/images/home/";

export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    // const { login } = useAuth();
    const { login, setUser } = useAuth();

    // const from = location.state?.from?.pathname || "/dashboard";
    const from = location.state?.from?.pathname;

    const [form, setForm] = useState({
        login: "",
        password: "",
        remember: false,
    });

    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrors({});
        setMessage("");
        setLoading(true);

        try {
            const response = await login(form);

            const redirectTo = response?.redirect_to || "/dashboard";

            if (redirectTo.startsWith("/admin")) {
                window.location.replace(redirectTo);
                return;
            }

            if (response?.user) {
                setUser(response.user);
            }

            navigate(redirectTo, { replace: true });
        } catch (error) {
            if (error.response?.status === 422) {
                setErrors(error.response.data.errors || {});
                setMessage(error.response.data.message || "ข้อมูลไม่ถูกต้อง");
            } else if (error.response?.status === 419) {
                setMessage("Session หมดอายุ กรุณาลองใหม่อีกครั้ง");
            } else {
                setMessage("ไม่สามารถเข้าสู่ระบบได้");
            }
        } finally {
            setLoading(false);
        }
    };

    // const handleSubmit = async (e) => {
    //     e.preventDefault();
    //     setErrors({});
    //     setMessage("");
    //     setLoading(true);

    //     try {
    //         const response = await login(form);

    //         const redirectTo = response?.redirect_to || from || "/dashboard";

    //         if (redirectTo.startsWith("/admin")) {
    //             window.location.replace(redirectTo);
    //             return;
    //         }

    //         navigate(redirectTo, { replace: true });
    //     } catch (error) {
    //         if (error.response?.status === 422) {
    //             setErrors(error.response.data.errors || {});
    //             setMessage(error.response.data.message || "ข้อมูลไม่ถูกต้อง");
    //         } else if (error.response?.status === 419) {
    //             setMessage("Session หมดอายุ กรุณาลองใหม่อีกครั้ง");
    //         } else {
    //             setMessage("ไม่สามารถเข้าสู่ระบบได้");
    //         }
    //     } finally {
    //         setLoading(false);
    //     }
    // };

    // const handleSubmitx = async (e) => {
    //     e.preventDefault();
    //     setErrors({});
    //     setMessage("");
    //     setLoading(true);

    //     try {
    //         await login(form);
    //         navigate(from, { replace: true });
    //     } catch (error) {
    //         if (error.response?.status === 422) {
    //             setErrors(error.response.data.errors || {});
    //             setMessage(error.response.data.message || "ข้อมูลไม่ถูกต้อง");
    //         } else if (error.response?.status === 419) {
    //             setMessage("Session หมดอายุ กรุณาลองใหม่อีกครั้ง");
    //         } else {
    //             setMessage("ไม่สามารถเข้าสู่ระบบได้");
    //         }
    //     } finally {
    //         setLoading(false);
    //     }
    // };

    return (
        <main className="min-h-screen overflow-hidden bg-violet-50 pt-28 text-slate-800 md:pt-30">
            <section className="relative min-h-[calc(100vh-8rem)] overflow-hidden">
                <img
                    src={`${ASSET}hero-bg.png`}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                />

                <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-violet-50/80 to-white/65" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(124,58,237,0.16),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(167,139,250,0.20),transparent_32%)]" />

                <div className="relative mx-auto grid max-w-7xl items-stretch gap-6 px-6 py-14 lg:grid-cols-12 lg:px-8 lg:py-20">


                    <div className="relative z-30 flex lg:col-span-5">
                        <div className="flex h-full w-full items-center rounded-[2rem] border border-white/70 bg-white/85 p-5 shadow-2xl shadow-violet-200/70 backdrop-blur">
                            <div className="w-full">
                                <div className="mb-6 text-center">
                                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-violet-100 text-violet-700 shadow-sm">
                                        <IconLogIn size={30} />
                                    </div>

                                    <h2 className="text-2xl font-black text-slate-900">
                                        เข้าสู่ระบบ
                                    </h2>

                                    <p className="mt-2 text-sm font-medium text-slate-500">
                                        Smart Care ระบบดูแลผู้เรียนอาชีวศึกษา
                                    </p>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-4">
                                    {message && (
                                        <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                                            {message}
                                        </div>
                                    )}

                                    <div>
                                        <label className="mb-1.5 block text-sm font-bold text-slate-700">
                                            ชื่อผู้ใช้งาน
                                        </label>

                                        <div className="relative">
                                            <UserRound
                                                size={18}
                                                className="absolute left-4 top-1/2 -translate-y-1/2 text-violet-400"
                                            />

                                            <input
                                                type="text"
                                                name="login"
                                                value={form.login}
                                                onChange={handleChange}
                                                placeholder="กรอกชื่อผู้ใช้งาน"
                                                className="block w-full rounded-2xl border border-violet-100 bg-violet-50/50 py-3.5 pl-11 pr-4 text-sm font-medium text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                            />
                                        </div>

                                        {(errors.login || errors.email) && (
                                            <p className="mt-1.5 text-sm font-medium text-red-500">
                                                {(errors.login || errors.email)[0]}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="mb-1.5 block text-sm font-bold text-slate-700">
                                            รหัสผ่าน
                                        </label>

                                        <div className="relative">
                                            <LockKeyhole
                                                size={18}
                                                className="absolute left-4 top-1/2 -translate-y-1/2 text-violet-400"
                                            />

                                            <input
                                                type="password"
                                                name="password"
                                                value={form.password}
                                                onChange={handleChange}
                                                placeholder="กรอกรหัสผ่าน"
                                                className="block w-full rounded-2xl border border-violet-100 bg-violet-50/50 py-3.5 pl-11 pr-4 text-sm font-medium text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                            />
                                        </div>

                                        {errors.password && (
                                            <p className="mt-1.5 text-sm font-medium text-red-500">
                                                {errors.password[0]}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex items-center justify-between gap-3">
                                        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600">
                                            <input
                                                name="remember"
                                                type="checkbox"
                                                checked={form.remember}
                                                onChange={handleChange}
                                                className="h-4 w-4 rounded border-violet-200 text-violet-600 focus:ring-violet-400"
                                            />
                                            จดจำการเข้าสู่ระบบ (30 วัน)
                                        </label>

                                        <Link
                                            to="/"
                                            className="inline-flex items-center gap-1 text-sm font-bold text-violet-600 hover:text-violet-700"
                                        >
                                            <ArrowLeft size={16} />
                                            หน้าหลัก
                                        </Link>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 px-5 py-4 text-base font-black text-white shadow-xl shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <IconLogIn size={20} />
                                        {loading
                                            ? "กำลังเข้าสู่ระบบ..."
                                            : "เข้าสู่ระบบ"}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>

                    <div className="relative lg:col-span-7">
                        <div className="relative h-full min-h-[520px] overflow-hidden rounded-[2.5rem]">
                            <div className="absolute inset-0 bg-gradient-to-r from-white/70 via-white/35 to-transparent" />
                            <div className="absolute -bottom-10 left-0 right-0 h-36 rounded-[60%_60%_0_0] bg-violet-300/35 blur-sm" />
                            <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-r from-violet-300/55 via-violet-200/35 to-transparent [clip-path:ellipse(75%_55%_at_25%_100%)]" />

                            <div className="relative z-20 max-w-[520px] px-3 pt-10 lg:pt-14 border border-violet-100">


                                <div className="mb-4 flex items-start gap-4">
                                    <img
                                        src="/app-icons/icon-96x96.png"
                                        alt="YVC Smart Care"
                                        className="mt-1 h-14 w-14 shrink-0 rounded-2xl object-cover shadow-lg shadow-violet-950/20 ring-1 ring-violet-200/70 sm:h-16 sm:w-16"
                                    />

                                    <div className="min-w-0">
                                        <h1 className="text-2xl font-black leading-tight text-slate-950 sm:text-2xl lg:text-2xl">
                                            ระบบดูแลผู้เรียน
                                            <span className="mt-1 block text-violet-700">
                                                อาชีวศึกษา ยะลา
                                            </span>
                                        </h1>
                                    </div>
                                </div>
                                <div className="mb-0 inline-flex items-center gap-2 text-md font-bold text-violet-700 shadow-sm backdrop-blur text-md md:text-xl">
                                    {/* <ShieldCheck size={30} /> */}
                                    Smart Care for Yala Vocational College
                                </div>
                                {/* <h1 className="text-2xl font-black leading-tight tracking-tight text-slate-900 md:text-3xl">
                                    ระบบดูแลผู้เรียน
                                    <span className="mt-1 block text-violet-700">
                                        อาชีวศึกษา ยะลา
                                    </span>
                                </h1> */}

                                <p className="mt-1 text-lg font-bold text-slate-700 md:text-xl">
                                    ดูแลด้วยใจ ใช้เทคโนโลยีอย่างสร้างสรรค์
                                </p>

                                <p className="mt-4 max-w-md text-base leading-8 text-slate-600">
                                    สำหรับครู ผู้บริหาร นักเรียน ผู้ปกครอง
                                    <br />
                                    และผู้เกี่ยวข้องในการติดตาม ดูแล
                                    <br />
                                    และวิเคราะห์ข้อมูลผู้เรียนอย่างเป็นระบบ
                                </p>

                                <div className="mt-6 grid max-w-md gap-3 sm:grid-cols-2">
                                    <div className="rounded-2xl bg-white/75 p-4 shadow-sm backdrop-blur">
                                        <CheckCircle2 className="mb-2 text-emerald-500" />
                                        <p className="text-sm font-bold text-slate-800">
                                            ติดตามการมาเรียน
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            มา สาย ลา ขาด
                                        </p>
                                    </div>

                                    <div className="rounded-2xl bg-white/75 p-4 shadow-sm backdrop-blur">
                                        <HeartHandshake className="mb-2 text-rose-500" />
                                        <p className="text-sm font-bold text-slate-800">
                                            ดูแลใกล้ชิด
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            ครูและผู้เกี่ยวข้อง
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <img
                                src={`${ASSET}hero-students.png`}
                                alt="นักเรียนอาชีวศึกษา"
                                className="pointer-events-none relative z-10 mx-auto -mt-2 w-full max-w-[620px] object-contain drop-shadow-2xl lg:absolute lg:bottom-0 lg:right-[-40px] lg:mt-0 lg:max-w-[620px]"
                            />
                        </div>
                    </div>

                </div>

                <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-violet-50 to-transparent" />
            </section>
        </main>
    );
}