import {
    Settings, LayoutDashboard, ShieldCheck, Building2, UsersRound,
    BookOpenText, ClipboardCheck, CalendarClock, GraduationCap,
    Bell, Bot, FolderKey, UserCog, ShieldUser,
} from "lucide-react";

// Presentation metadata only. Labels mirror RolePermissionSeeder::permissionGroups.
// Unknown groups remain visible; this map never determines authorization.
export const permissionGroupUi = {
    system: { label: "ระบบ", icon: Settings, tone: "bg-slate-100 text-slate-600" },
    dashboard: { label: "แดชบอร์ด", icon: LayoutDashboard, tone: "bg-blue-50 text-blue-700" },
    "user-management": { label: "ผู้ใช้ บทบาท และสิทธิ์", icon: ShieldCheck, tone: "bg-violet-50 text-violet-700" },
    "master-data": { label: "ข้อมูลพื้นฐาน", icon: Building2, tone: "bg-sky-50 text-sky-700" },
    people: { label: "ข้อมูลบุคคล", icon: UsersRound, tone: "bg-teal-50 text-teal-700" },
    academic: { label: "วิชาการ", icon: BookOpenText, tone: "bg-blue-50 text-blue-700" },
    "attendance-admin": { label: "การเช็คชื่อ ฝั่งผู้ดูแล", icon: ClipboardCheck, tone: "bg-amber-50 text-amber-700" },
    "teacher-attendance": { label: "การเช็คชื่อของครู", icon: ClipboardCheck, tone: "bg-amber-50 text-amber-700" },
    "teacher-work": { label: "งานครูผู้สอน", icon: GraduationCap, tone: "bg-sky-50 text-sky-700" },
    advisor: { label: "งานครูที่ปรึกษา", icon: UserCog, tone: "bg-teal-50 text-teal-700" },
    "morning-assembly": { label: "เช็คชื่อหน้าเสาธง", icon: CalendarClock, tone: "bg-amber-50 text-amber-700" },
    "teaching-supervision": { label: "นิเทศการสอน", icon: ClipboardCheck, tone: "bg-violet-50 text-violet-700" },
    guardian: { label: "งานผู้ปกครอง", icon: ShieldUser, tone: "bg-teal-50 text-teal-700" },
    notifications: { label: "การแจ้งเตือน", icon: Bell, tone: "bg-rose-50 text-rose-700" },
    robot: { label: "Smart Care Robot", icon: Bot, tone: "bg-indigo-50 text-indigo-700" },
    other: { label: "อื่น ๆ", icon: FolderKey, tone: "bg-slate-100 text-slate-600" },
};

export function getPermissionGroupUi(group) {
    return Object.hasOwn(permissionGroupUi, group)
        ? permissionGroupUi[group]
        : { ...permissionGroupUi.other, label: group };
}
