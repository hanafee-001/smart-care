import { UserRoundCheck, UsersRound } from "lucide-react";

const views = [
    {
        key: "teams",
        label: "จัดการตามชุด",
        description: "เลือกชุดคณะกรรมการ แล้วเพิ่มหรือจัดการครูภายในชุด",
        icon: UsersRound,
    },
    {
        key: "teachers",
        label: "จัดสรรตามครู",
        description: "เลือกครูหลายคน แล้วกำหนดชุดคณะกรรมการปลายทาง",
        icon: UserRoundCheck,
    },
];

export default function AssignmentViewTabs({ activeView, onChange }) {
    return (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {views.map((view) => {
                const Icon = view.icon;
                const active = activeView === view.key;

                return (
                    <button
                        key={view.key}
                        type="button"
                        onClick={() => onChange(view.key)}
                        className={`rounded-2xl border p-4 text-left transition ${
                            active
                                ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                                : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50"
                        }`}
                    >
                        <div className="flex items-start gap-3">
                            <div
                                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                                    active
                                        ? "bg-blue-600 text-white"
                                        : "bg-slate-100 text-slate-600"
                                }`}
                            >
                                <Icon size={21} />
                            </div>

                            <div className="min-w-0">
                                <div
                                    className={`font-bold ${
                                        active
                                            ? "text-blue-800"
                                            : "text-slate-800"
                                    }`}
                                >
                                    {view.label}
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                                    {view.description}
                                </p>
                            </div>
                        </div>
                    </button>
                );
            })}
        </div>
    );
}
