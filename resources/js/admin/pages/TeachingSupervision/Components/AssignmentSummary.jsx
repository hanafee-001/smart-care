import {
    CircleUserRound,
    UserCheck,
    UserRoundX,
    UsersRound,
} from "lucide-react";

export default function AssignmentSummary({ cycle }) {
    if (!cycle) return null;

    const items = [
        {
            label: "ครูทั้งหมด",
            value: cycle.teachers_count || 0,
            icon: CircleUserRound,
            className: "border-slate-200 bg-slate-50 text-slate-700",
            iconClassName: "bg-slate-200 text-slate-700",
        },
        {
            label: "จัดสรรแล้ว",
            value: cycle.assigned_count || 0,
            icon: UserCheck,
            className: "border-emerald-200 bg-emerald-50 text-emerald-800",
            iconClassName: "bg-emerald-100 text-emerald-700",
        },
        {
            label: "ยังไม่ได้จัดสรร",
            value: cycle.unassigned_count || 0,
            icon: UserRoundX,
            className: "border-amber-200 bg-amber-50 text-amber-800",
            iconClassName: "bg-amber-100 text-amber-700",
        },
        {
            label: "ชุดคณะกรรมการ",
            value: cycle.teams?.length || 0,
            icon: UsersRound,
            className: "border-blue-200 bg-blue-50 text-blue-800",
            iconClassName: "bg-blue-100 text-blue-700",
        },
    ];

    return (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {items.map((item) => {
                const Icon = item.icon;

                return (
                    <div
                        key={item.label}
                        className={`rounded-2xl border p-4 ${item.className}`}
                    >
                        <div className="flex items-center gap-3">
                            <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.iconClassName}`}
                            >
                                <Icon size={20} />
                            </div>

                            <div className="min-w-0">
                                <div className="text-2xl font-black">
                                    {item.value}
                                </div>
                                <div className="truncate text-xs font-semibold opacity-80 sm:text-sm">
                                    {item.label}
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
