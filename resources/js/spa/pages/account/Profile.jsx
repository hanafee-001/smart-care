import { useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    BadgeCheck,
    Building2,
    IdCard,
    Loader2,
    Mail,
    Phone,
    RefreshCw,
    ShieldCheck,
    UserCircle,
    ShieldEllipsis as IconRole,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

function InfoItem({ icon: Icon, label, value }) {
    return (
        <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
            <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                    <Icon size={20} />
                </span>

                <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-400">{label}</p>
                    <p className="mt-1 break-words text-sm font-bold text-slate-700">
                        {value || "-"}
                    </p>
                </div>
            </div>
        </div>
    );
}

function SectionCard({ title, description, children }) {
    return (
        <section className="rounded-[1.75rem] border border-white/70 bg-white/90 p-5 shadow-xl shadow-violet-950/5 backdrop-blur">
            <div className="mb-4">
                <h2 className="text-base font-black text-slate-800">{title}</h2>
                {description && (
                    <p className="mt-1 text-sm font-medium text-slate-500">
                        {description}
                    </p>
                )}
            </div>

            {children}
        </section>
    );
}

export default function Profile() {
    const { user } = useAuth();

    const [profileData, setProfileData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    const fallbackUser = useMemo(() => {
        return {
            user,
            profile_type: null,
            profile: null,
        };
    }, [user]);

    const loadProfile = async () => {
        setLoading(true);
        setErrorMessage("");

        try {
            const response = await window.axios.get("/api/account/profile");
            setProfileData(response.data);
        } catch (error) {
            console.error("Load profile failed:", error);

            setProfileData(fallbackUser);

            if (error.response?.status === 404) {
                setErrorMessage(
                    "ยังไม่พบ API /api/account/profile ฝั่ง Backend จึงแสดงข้อมูลพื้นฐานจาก session ก่อน"
                );
            } else if (error.response?.status === 401) {
                setErrorMessage("กรุณาเข้าสู่ระบบใหม่อีกครั้ง");
            } else {
                setErrorMessage("ไม่สามารถโหลดข้อมูลโปรไฟล์ได้ในขณะนี้");
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProfile();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const account = profileData?.user || user || {};
    const profile = profileData?.profile || {};
    const profileType = profileData?.profile_type || "";

    const displayName = account?.name || "ผู้ใช้งาน";
    const firstLetter = displayName.charAt(0).toUpperCase();

    // const roleLabel =
    //     account?.role_name_th ||
    //     account?.role_name ||
    //     (Array.isArray(account?.roles) ? account.roles.join(", ") : "") ||
    //     "ผู้ใช้งาน";

    const roleLabels = Array.isArray(account?.roles_detail)
        ? account.roles_detail.map((role) => role.display_name_th || role.name)
        : account?.role_name_th
        ? [account.role_name_th]
        : account?.role_name
        ? [account.role_name]
        : Array.isArray(account?.roles)
        ? account.roles
        : ["ผู้ใช้งาน"];

    const roleLabel = roleLabels.join(", ");

    const departmentName =
        profile?.department?.name_th ||
        profile?.department_name ||
        profile?.department ||
        "-";

    const position = profile?.position || profile?.department_role_label || "-";

    return (
        <div className="space-y-5">
            <section className="overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-2xl shadow-violet-950/10">
                <div className="relative bg-gradient-to-br from-violet-600 via-fuchsia-500 to-indigo-600 px-5 py-6 text-white sm:px-7">
                    <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/15 blur-3xl" />
                    <div className="absolute -bottom-14 left-12 h-36 w-36 rounded-full bg-white/10 blur-3xl" />

                    <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4">
                            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-white/60 bg-white/15 text-2xl font-black shadow-xl">
                                {firstLetter}
                            </div>

                            <div className="min-w-0">
                                <h1 className="truncate text-2xl font-black">
                                    {displayName}
                                </h1>
                                {/* <p className="mt-1 text-sm font-semibold text-white/75">
                                    {roleLabel}
                                </p> */}

                                <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 pl-1 pr-2 py-1 text-sm font-bold ring-1 ring-white/20">
                                    <IconRole size={18} />
                                    {roleLabel}
                                    {/* บัญชีผู้ใช้งาน Smart Care */}
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={loadProfile}
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/15 px-4 py-2.5 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {loading ? (
                                <Loader2 size={18} className="animate-spin" />
                            ) : (
                                <RefreshCw size={18} />
                            )}
                            โหลดใหม่
                        </button>
                    </div>
                </div>

                {errorMessage && (
                    <div className="border-b border-amber-100 bg-amber-50 px-5 py-3 text-sm font-semibold text-amber-800 sm:px-7">
                        <div className="flex items-start gap-2">
                            <AlertCircle size={18} className="mt-0.5 shrink-0" />
                            <span>{errorMessage}</span>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="flex items-center justify-center gap-3 px-5 py-12 text-sm font-bold text-slate-500">
                        <Loader2 size={22} className="animate-spin text-violet-600" />
                        กำลังโหลดข้อมูลโปรไฟล์...
                    </div>
                ) : (
                    <div className="grid gap-5 p-5 sm:p-7 lg:grid-cols-2">
                        <SectionCard
                            title="ข้อมูลบัญชี"
                            description="ข้อมูลสำหรับเข้าสู่ระบบและระบุตัวตนใน Smart Care"
                        >
                            <div className="grid gap-3">
                                <InfoItem
                                    icon={UserCircle}
                                    label="ชื่อบัญชี"
                                    value={account?.name}
                                />
                                <InfoItem
                                    icon={IdCard}
                                    label="Username"
                                    value={account?.username}
                                />
                                <InfoItem
                                    icon={Mail}
                                    label="อีเมล"
                                    value={account?.email}
                                />
                                <InfoItem
                                    icon={ShieldCheck}
                                    label="บทบาท"
                                    value={roleLabel}
                                />
                            </div>
                        </SectionCard>

                        <SectionCard
                            title="ข้อมูลบุคคล"
                            description="ข้อมูลจาก profile ที่ผูกกับบัญชีผู้ใช้"
                        >
                            <div className="grid gap-3">
                                <InfoItem
                                    icon={UserCircle}
                                    label="ประเภทโปรไฟล์"
                                    value={profileType}
                                />
                                <InfoItem
                                    icon={Phone}
                                    label="เบอร์โทร"
                                    value={profile?.phone}
                                />
                                <InfoItem
                                    icon={Building2}
                                    label="แผนก/หน่วยงาน"
                                    value={departmentName}
                                />
                                <InfoItem
                                    icon={BadgeCheck}
                                    label="ตำแหน่ง"
                                    value={position}
                                />
                            </div>
                        </SectionCard>
                    </div>
                )}
            </section>
        </div>
    );
}