import { Link } from "@inertiajs/react";
import {
    CalendarRange,
    ClipboardCheck,
    UsersRound,
    UserRoundCheck,
    BarChart3,
    FileText,
} from "lucide-react";

const tabs = [
    {
        key: "cycles",
        label: "รอบนิเทศ",
        icon: CalendarRange,
        href: "/admin/teaching-supervision",
        enabled: true,
    },
    {
        key: "forms",
        label: "แบบประเมิน",
        icon: ClipboardCheck,
        href: "/admin/teaching-supervision/forms",
        enabled: true,
    },
    {
        key: "teams",
        label: "ชุดคณะกรรมการ",
        icon: UsersRound,
        href: "/admin/teaching-supervision/teams",
        enabled: true,
    },
    {
        key: "assignments",
        label: "จัดสรรครู",
        icon: UserRoundCheck,
        href: "/admin/teaching-supervision/assignments",
        enabled: true,
    },
    {
        key: "tracking",
        label: "ติดตามสถานะ",
        icon: BarChart3,
        href: "/admin/teaching-supervision/tracking",
        enabled: true,
    },
    {
        key: "reports",
        label: "รายงาน",
        icon: FileText,
        href: "/admin/teaching-supervision/reports",
        enabled: true,
    },
];

export default function TeachingSupervisionTabs({ activeTab }) {
    return (
        <div className="overflow-x-auto border-b border-slate-200">
            <div className="flex min-w-max gap-1 pb-2">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.key;
                    const className = `inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                        active
                            ? "bg-blue-600 text-white"
                            : tab.enabled
                              ? "text-slate-600 hover:bg-slate-100"
                              : "cursor-not-allowed text-slate-300"
                    }`;

                    if (tab.enabled) {
                        return (
                            <Link
                                key={tab.key}
                                href={tab.href}
                                preserveScroll
                                className={className}
                            >
                                <Icon size={17} />
                                <span>{tab.label}</span>
                            </Link>
                        );
                    }

                    return (
                        <button
                            key={tab.key}
                            type="button"
                            disabled
                            title="จะพัฒนาในขั้นตอนถัดไป"
                            className={className}
                        >
                            <Icon size={17} />
                            <span>{tab.label}</span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-400">
                                เร็ว ๆ นี้
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
