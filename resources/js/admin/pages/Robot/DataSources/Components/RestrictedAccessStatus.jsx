import { Lock, Clock, CheckCircle } from "lucide-react";
export default function RestrictedAccessStatus({ status }) {
    const states = {
        not_allowed: { label: "ยังไม่อนุญาต", icon: Lock, color: "text-slate-600" },
        unavailable: { label: "บริการยังไม่พร้อมใช้งาน", icon: Clock, color: "text-amber-700" },
        restricted: { label: "จำกัดตามสิทธิ์", icon: CheckCircle, color: "text-emerald-700" },
    };
    const { label, icon: Icon, color } = states[status] || states.unavailable;
    return <div className={`flex items-center gap-2 font-medium ${color}`}>
        <Icon size={18} aria-hidden="true" />
        <span>{label}</span>
    </div>;
}
