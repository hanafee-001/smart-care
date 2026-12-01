import {
    LayoutDashboard as DashboardIcon,
    Bot as RobotIcon,
    CalendarCheck as AttendanceIcon,
    ShieldCheck as AdminIcon,
    UsersRound as IconStudents,
    BookOpenCheck as IconBookOpenCheck,
    CalendarClock as IconCalendarClock,
    Mail as IconMail,
    Bell as IconBell,
    AlertTriangle as IconAlertTriangle,
    HeartHandshake as IconGuardianCare,
    Flag as IconFlag,
    ClipboardCheck as IconTeachingSupervision,
    ListChecks as IconTeachingEvaluation,
} from "lucide-react";

export const userSidebarMenu = [
    {
        key: "main",
        label: null,
        items: [
            {
                label: "แดชบอร์ด",
                href: "/dashboard",
                icon: DashboardIcon,
                color: "text-violet-600",
                permission: "spa-dashboard.view",
            },
            {
                label: "การแจ้งเตือน",
                href: "/notifications",
                icon: IconBell,
                color: "text-fuchsia-500",
                permission: null,
            },
        ],
    },
    {
        key: "robot",
        label: "Smart Care Robot",
        items: [{
            label: "Robot Dashboard",
            href: "/admin/robot/dashboard",
            icon: RobotIcon,
            color: "text-indigo-500",
            permission: "robot.dashboard.view",
            external: true,
        }],
    },
    {
        key: "teacher",
        label: "ครูผู้สอน",
        items: [
            {
                label: "เช็คชื่อเข้าเรียน",
                href: "/teacher/attendance",
                icon: AttendanceIcon,
                color: "text-orange-500",
                permission: "teacher-attendance.view",
            },
            {
                label: "ตารางสอน",
                href: "/teacher/class-schedules",
                icon: IconCalendarClock,
                color: "text-blue-500",
                permission: "teacher-class-schedules.view",
            },
        ],
    },
    {
        key: "avisor",
        label: "ครูที่ปรึกษา",
        items: [
            {
                label: "เช็คชื่อหน้าเสาธง",
                href: "/teacher/morning-assembly",
                icon: IconFlag,
                color: "text-amber-500",
                permission: "morning-assembly.view",
            },
            {
                label: "ติดตามการเข้าเรียน",
                href: "/teacher/advisor-attendance",
                icon: IconAlertTriangle,
                color: "text-rose-500",
                permission: "advisor-attendance.view",
            },
            {
                label: "จัดการลงทะเบียนเรียน",
                href: "/teacher/enrollments",
                icon: IconBookOpenCheck,
                color: "text-emerald-500",
                permission: "teacher-enrollments.view",
            },
            {
                label: "ข้อมูลนักเรียน",
                href: "/teacher/students",
                icon: IconStudents,
                color: "text-sky-400",
                permission: "advisor-students.view",
            },
        ],
    },
    {
        key: "teaching-supervision",
        label: "การนิเทศการสอน",
        items: [
            {
                label: "งานนิเทศของฉัน",
                href: "/teaching-supervision",
                icon: IconTeachingSupervision,
                color: "text-teal-500",
                permission: "teaching-supervision.view",
            },
            {
                label: "งานประเมินของฉัน",
                href: "/teaching-supervision/evaluations",
                icon: IconTeachingEvaluation,
                color: "text-indigo-500",
                permission: "teaching-supervision.view-assigned",
                requiresTeachingSupervisionEvaluator: true,
            },
        ],
    },
    {
        key: "guardian",
        label: "ผู้ปกครอง",
        items: [
            {
                label: "การเข้าเรียนของบุตรหลาน",
                href: "/guardian/attendance",
                icon: IconGuardianCare,
                color: "text-fuchsia-500",
                permission: "guardian-attendance.view",
            },
        ],
    },
    {
        key: "help",
        label: "ช่วยเหลือ",
        items: [
            {
                label: "ติดต่อเรา",
                href: "/help/contact",
                icon: IconMail,
                color: "text-violet-500",
                permission: null,
            },
            {
                label: "ผู้ดูแลระบบ",
                href: "/admin/dashboard",
                icon: AdminIcon,
                color: "text-indigo-500",
                permission: "system.manage",
                external: true,
            },
        ],
    },
];
