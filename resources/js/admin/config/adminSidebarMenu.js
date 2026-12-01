import {
    LayoutDashboard as IconDashboard,
    BriefcaseBusiness as IconExecutive,
    Building2 as IconDepartment,
    BookOpenText as IconProgram,
    UsersRound as IconGroup,
    UserCog as IconTeacher,
    GraduationCap as IconStudent,
    ShieldUser as IconGuardian,
    CalendarClock as IconSchedule,
    CalendarRange as IconAcademicYear,
    ShieldEllipsis as IconRole,
    BookOpenText as IconBookOpenText,
    KeySquare as IconPermission,
    CalendarClock as IconCalendarClock,
    ClipboardList as IconClipboardList,
    ClipboardCheck as IconTeachingSupervision,
    Users as IconUsers
} from "lucide-react";
import { robotSidebarGroup } from './robotSidebarMenu';

export const adminSidebarMenu = [
    robotSidebarGroup,
    {
        title: "ภาพรวมระบบ",
        items: [
            {
                label: "Dashboard",
                href: "/admin/dashboard",
                icon: IconDashboard,
                color: "text-blue-500",
                permission: "dashboard.view",
            },
        ],
    },

    {
        title: "บุคลากร",
        items: [
            {
                label: "ผู้บริหาร",
                href: "/admin/executives",
                icon: IconExecutive,
                color: "text-indigo-500",
                permission: "executives.view",
            },
            {
                label: "ครู",
                href: "/admin/teachers",
                icon: IconTeacher,
                color: "text-emerald-500",
                permission: "teachers.view",
            },
            {
                label: "นักเรียน",
                href: "/admin/students",
                icon: IconStudent,
                color: "text-cyan-500",
                permission: "students.view",
            },
            {
                label: "ผู้ปกครอง",
                href: "/admin/guardians",
                icon: IconGuardian,
                color: "text-rose-500",
                permission: "guardians.view",
            },
        ],
    },
    {
        title: "โครงสร้างสถานศึกษา",
        items: [
            {
                label: "แผนกวิชา",
                href: "/admin/departments",
                icon: IconDepartment,
                color: "text-orange-500",
                permission: "departments.view",
            },
            {
                label: "สาขาวิชา",
                href: "/admin/programs",
                icon: IconProgram,
                color: "text-green-500",
                permission: "programs.view",
            },
            {
                label: "กลุ่มผู้เรียน",
                href: "/admin/groups",
                icon: IconGroup,
                color: "text-violet-500",
                permission: "groups.view",
            },
        ],
    },
    {
        title: "งานวิชาการ",
        items: [
            {
                label: "ปีการศึกษา",
                href: "/admin/academic-years",
                icon: IconAcademicYear,
                color: "text-blue-500",
                permission: "academic-years.view",
            },
            {
                label: "รายวิชา",
                href: "/admin/subjects",
                icon: IconBookOpenText,
                color: "text-cyan-500",
                permission: "subjects.view",
            },
            {
                label: "ตารางสอน",
                href: "/admin/class-schedules",
                icon: IconCalendarClock,
                color: "text-violet-500",
                permission: "class-schedules.view",
            },
            {
                label: "ลงทะเบียนรายวิชา",
                href: "/admin/enrollments",
                icon: IconClipboardList,
                color: "text-emerald-500",
                permission: "enrollments.view",
            },
            {
                label: "นิเทศการสอน",
                href: "/admin/teaching-supervision",
                icon: IconTeachingSupervision,
                color: "text-amber-500",
                permission: "teaching-supervision.manage-cycles",
            },
        ],
    },

    {
        title: "ระบบและสิทธิ์",
        items: [
            {
                label: "จัดการผู้ใช้งาน",
                href: route("admin.users.index"),
                icon: IconUsers,
                color: "text-blue-500",
                permission: "users.view",
            },
            {
                label: "Roles",
                href: "/admin/roles",
                icon: IconRole,
                color: "text-yellow-500",
                permission: "roles.view",
            },
            {
                label: "Permissions",
                href: "/admin/permissions",
                icon: IconPermission,
                color: "text-red-500",
                permission: "permissions.view",
            },
        ],
    },
];

// export const adminSidebarMenu = [
//     {
//         title: "Main",
//         items: [
//             {
//                 label: "Dashboard",
//                 href: "/admin/dashboard",
//                 icon: IconDashboard,
//                 color: "text-blue-500",
//                 permission: "dashboard.view",
//             },
//         ],
//     },
//     {
//         title: "Academic Management",
//         items: [
//             {
//                 label: "ผู้บริหาร",
//                 href: "/admin/executives",
//                 icon: IconExecutive,
//                 color: "text-indigo-500",
//                 permission: "executives.view",
//             },
//             {
//                 label: "แผนกวิชา",
//                 href: "/admin/departments",
//                 icon: IconDepartment,
//                 color: "text-orange-500",
//                 permission: "departments.view",
//             },
//             {
//                 label: "สาขาวิชา",
//                 href: "/admin/programs",
//                 icon: IconProgram,
//                 color: "text-green-500",
//                 permission: "programs.view",
//             },
//             {
//                 label: "กลุ่มผู้เรียน",
//                 href: "/admin/groups",
//                 icon: IconGroup,
//                 color: "text-violet-500",
//                 permission: "groups.view",
//             },
//             {
//                 label: "ครู",
//                 href: "/admin/teachers",
//                 icon: IconTeacher,
//                 color: "text-emerald-500",
//                 permission: "teachers.view",
//             },
//             {
//                 label: "นักเรียน",
//                 href: "/admin/students",
//                 icon: IconStudent,
//                 color: "text-cyan-500",
//                 permission: "students.view",
//             },
//             {
//                 label: "ผู้ปกครอง",
//                 href: "/admin/guardians",
//                 icon: IconGuardian,
//                 color: "text-rose-500",
//                 permission: "guardians.view",
//             },
//             {
//                 label: "ตารางสอน",
//                 href: "/admin/class-schedules",
//                 icon: IconCalendarClock,
//                 color: "text-violet-500",
//                 permission: "class-schedules.view",
//             },
//             {
//                 label: "รายวิชา",
//                 href: "/admin/subjects",
//                 icon: IconBookOpenText,
//                 color: "text-cyan-500",
//                 permission: "subjects.view",
//             },
//             {
//                 label: "ปีการศึกษา",
//                 href: "/admin/academic-years",
//                 icon: IconAcademicYear,
//                 color: "text-blue-500",
//                 permission: "academic-years.view",
//             },
//         ],
//     },
//     {
//         title: "System",
//         items: [
//             {
//                 label: "Roles",
//                 href: "/admin/roles",
//                 icon: IconRole,
//                 color: "text-yellow-500",
//                 permission: "roles.view",
//             },
//             {
//                 label: "Permissions",
//                 href: "/admin/permissions",
//                 icon: IconPermission,
//                 color: "text-red-500",
//                 permission: "permissions.view",
//             },
//         ],
//     },
// ];
