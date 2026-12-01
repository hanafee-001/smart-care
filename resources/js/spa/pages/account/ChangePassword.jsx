import { useState } from "react";
import {
    AlertCircle,
    CheckCircle2,
    Eye,
    EyeOff,
    Loader2,
    LockKeyhole,
    ShieldCheck,
} from "lucide-react";

function PasswordInput({
    label,
    name,
    value,
    onChange,
    error,
    autoComplete,
    show,
    onToggleShow,
}) {
    return (
        <div>
            <label className="mb-1.5 block text-sm font-bold text-slate-700">
                {label}
            </label>

            <div className="relative">
                <input
                    type={show ? "text" : "password"}
                    name={name}
                    value={value}
                    onChange={onChange}
                    autoComplete={autoComplete}
                    className={`w-full rounded-2xl border bg-white px-4 py-3 pr-12 text-sm font-semibold text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-violet-400 focus:ring-4 focus:ring-violet-100 ${
                        error
                            ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                            : "border-slate-200"
                    }`}
                />

                <button
                    type="button"
                    onClick={onToggleShow}
                    className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                    aria-label={show ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>

            {error && (
                <p className="mt-1.5 text-xs font-semibold text-red-600">
                    {error}
                </p>
            )}
        </div>
    );
}

export default function ChangePassword() {
    const [form, setForm] = useState({
        current_password: "",
        password: "",
        password_confirmation: "",
    });

    const [showPassword, setShowPassword] = useState({
        current_password: false,
        password: false,
        password_confirmation: false,
    });

    const [errors, setErrors] = useState({});
    const [successMessage, setSuccessMessage] = useState("");
    const [generalError, setGeneralError] = useState("");
    const [processing, setProcessing] = useState(false);

    const updateField = (event) => {
        const { name, value } = event.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));

        setErrors((prev) => ({
            ...prev,
            [name]: null,
        }));

        setSuccessMessage("");
        setGeneralError("");
    };

    const toggleShowPassword = (name) => {
        setShowPassword((prev) => ({
            ...prev,
            [name]: !prev[name],
        }));
    };

    const resetForm = () => {
        setForm({
            current_password: "",
            password: "",
            password_confirmation: "",
        });

        setErrors({});
        setGeneralError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setProcessing(true);
        setErrors({});
        setGeneralError("");
        setSuccessMessage("");

        try {
            const response = await window.axios.put(
                "/api/account/password",
                form,
            );

            setSuccessMessage(
                response.data?.message || "เปลี่ยนรหัสผ่านเรียบร้อยแล้ว",
            );

            resetForm();
        } catch (error) {
            console.error("Change password failed:", error);

            if (error.response?.status === 422) {
                setErrors(error.response.data?.errors || {});
                setGeneralError(error.response.data?.message || "");
            } else if (error.response?.status === 404) {
                setGeneralError(
                    "ยังไม่พบ API /api/account/password ฝั่ง Backend จึงยังเปลี่ยนรหัสผ่านไม่ได้",
                );
            } else if (error.response?.status === 401) {
                setGeneralError("กรุณาเข้าสู่ระบบใหม่อีกครั้ง");
            } else {
                setGeneralError("ไม่สามารถเปลี่ยนรหัสผ่านได้ในขณะนี้");
            }
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="w-full">
            <section className="overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-2xl shadow-violet-950/10">
                <div className="relative bg-gradient-to-br from-sky-600 via-violet-600 to-indigo-600 px-5 py-6 text-white sm:px-7">
                    <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/15 blur-3xl" />
                    <div className="absolute -bottom-14 left-12 h-36 w-36 rounded-full bg-white/10 blur-3xl" />

                    <div className="relative flex items-start gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
                            <LockKeyhole size={28} />
                        </div>

                        <div>
                            <h1 className="text-2xl font-black">
                                เปลี่ยนรหัสผ่าน
                            </h1>
                            <p className="mt-1 text-sm font-semibold text-white/75">
                                เพื่อความปลอดภัย
                                กรุณากรอกรหัสผ่านเดิมก่อนตั้งรหัสผ่านใหม่
                            </p>
                        </div>
                    </div>
                </div>

                <div className="p-5 sm:p-7">
                    <div className="mx-auto max-w-3xl">
                        <div className="mb-5 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-800">
                            <div className="flex items-start gap-2">
                                <ShieldCheck
                                    size={18}
                                    className="mt-0.5 shrink-0"
                                />
                                <span>
                                    แนะนำให้ใช้รหัสผ่านอย่างน้อย 8 ตัวอักษร
                                    และไม่ควรใช้รหัสผ่านเดียวกับระบบอื่น
                                </span>
                            </div>
                        </div>

                        {successMessage && (
                            <div className="mb-5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
                                <div className="flex items-start gap-2">
                                    <CheckCircle2
                                        size={18}
                                        className="mt-0.5 shrink-0"
                                    />
                                    <span>{successMessage}</span>
                                </div>
                            </div>
                        )}

                        {generalError && (
                            <div className="mb-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                                <div className="flex items-start gap-2">
                                    <AlertCircle
                                        size={18}
                                        className="mt-0.5 shrink-0"
                                    />
                                    <span>{generalError}</span>
                                </div>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <PasswordInput
                                label="รหัสผ่านเดิม"
                                name="current_password"
                                value={form.current_password}
                                onChange={updateField}
                                error={errors.current_password?.[0]}
                                autoComplete="current-password"
                                show={showPassword.current_password}
                                onToggleShow={() =>
                                    toggleShowPassword("current_password")
                                }
                            />

                            <PasswordInput
                                label="รหัสผ่านใหม่"
                                name="password"
                                value={form.password}
                                onChange={updateField}
                                error={errors.password?.[0]}
                                autoComplete="new-password"
                                show={showPassword.password}
                                onToggleShow={() =>
                                    toggleShowPassword("password")
                                }
                            />

                            <PasswordInput
                                label="ยืนยันรหัสผ่านใหม่"
                                name="password_confirmation"
                                value={form.password_confirmation}
                                onChange={updateField}
                                error={errors.password_confirmation?.[0]}
                                autoComplete="new-password"
                                show={showPassword.password_confirmation}
                                onToggleShow={() =>
                                    toggleShowPassword("password_confirmation")
                                }
                            />

                            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    disabled={processing}
                                    className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70"
                                >
                                    ล้างข้อมูล
                                </button>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-70"
                                >
                                    {processing && (
                                        <Loader2
                                            size={18}
                                            className="animate-spin"
                                        />
                                    )}
                                    บันทึกรหัสผ่านใหม่
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </section>
        </div>
    );
}
