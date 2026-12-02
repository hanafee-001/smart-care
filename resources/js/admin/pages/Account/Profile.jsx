import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import AdminLayout from "../../layouts/AdminLayout";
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

function InfoItem({ icon: Icon, label, value }) {
    return (
        <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
            <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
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
        <section className="rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4">
                <h2 className="text-base font-bold text-slate-800">{title}</h2>
                {description && (
                    <p className="mt-1 text-sm text-slate-500">
                        {description}
                    </p>
                )}
            </div>

            {children}
        </section>
    );
}

export default function Profile() {
    const [profileData, setProfileData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    const loadProfile = async () => {
        setLoading(true);
        setErrorMessage("");

        try {
            const response = await axios.get("/api/account/profile");
            setProfileData(response.data);
        } catch (error) {
            console.error("Load admin profile failed:", error);

            if (error.response?.status === 401) {
                setErrorMessage("กรุณาเข้าสู่ระบบใหม่อีกครั้ง");
            } else if (error.response?.status === 404) {
                setErrorMessage("ยังไม่พบ API /api/account/profile");
            } else {
                setErrorMessage("ไม่สามารถโหลดข้อมูลโปรไฟล์ได้ในขณะนี้");
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProfile();
    }, []);

    const account = profileData?.user || {};
    const profile = profileData?.profile || {};
    const profileType = profileData?.profile_type || "";

    const displayName = account?.name || "ผู้ใช้งาน";
    const firstLetter = displayName.charAt(0).toUpperCase();

    const roleLabels = useMemo(() => {
        if (Array.isArray(account?.roles_detail) && account.roles_detail.length > 0) {
            return account.roles_detail.map((role) => role.display_name_th || role.name);
        }

        if (account?.role_name_th) return [account.role_name_th];
        if (account?.role_name) return [account.role_name];
        if (Array.isArray(account?.roles) && account.roles.length > 0) return account.roles;

        return ["ผู้ใช้งาน"];
    }, [account]);

    const roleText = roleLabels.join(", ");

    const departmentName =
        profile?.department?.name_th ||
        profile?.division?.name_th ||
        profile?.student_group?.name_th ||
        "-";

    const position =
        typeof profile?.position === "object"
            ? profile?.position?.name_th
            : profile?.position || "-";

    return (
        <div className="space-y-6">
            <section className="overflow-hidden rounded-2xl bg-white shadow-xl">
                <div className="relative bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-6 text-white">
                    <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />

                    <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                        <div className="flex items-center gap-4">
                            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-white/60 bg-white/15 text-2xl font-black shadow-xl">
                                {firstLetter}
                            </div>

                            <div className="min-w-0">
                                <h1 className="truncate text-2xl font-bold">
                                    {displayName}
                                </h1>

                                {/* <p
                                    className="mt-1 max-w-xl truncate text-sm font-semibold text-white/75"
                                    title={roleText}
                                >
                                    {roleText}
                                </p> */}

                                <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/15 pl-1 pr-2 py-1 text-xs font-bold ring-2 ring-white/20">
                                    <IconRole size={18} />
                                    {roleText}
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={loadProfile}
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-70"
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
                    <div className="border-b border-amber-100 bg-amber-50 px-6 py-3 text-sm font-semibold text-amber-800">
                        <div className="flex items-start gap-2">
                            <AlertCircle size={18} className="mt-0.5 shrink-0" />
                            <span>{errorMessage}</span>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="flex items-center justify-center gap-3 px-6 py-12 text-sm font-bold text-slate-500">
                        <Loader2 size={22} className="animate-spin text-blue-600" />
                        กำลังโหลดข้อมูลโปรไฟล์...
                    </div>
                ) : (
                    <div className="grid gap-6 p-6 lg:grid-cols-2">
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
                                    value={roleText}
                                />
                            </div>
                        </SectionCard>

                        <SectionCard
                            title="ข้อมูลบุคคล"
                            description="ข้อมูลจากโปรไฟล์ที่ผูกกับบัญชีผู้ใช้"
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

Profile.layout = (page) => (
    <AdminLayout title="ข้อมูลส่วนตัว">{page}</AdminLayout>
);