import { CircleCheckBig, Clock3, FileWarning, UsersRound } from "lucide-react";

const cards = [
    {
        key: "total",
        label: "ครูที่ถูกจัดสรรทั้งหมด",
        icon: UsersRound,
        className: "bg-blue-50 text-blue-700 ring-blue-100",
    },
    {
        key: "not_submitted",
        label: "ครูที่ยังไม่ส่งข้อมูล",
        icon: FileWarning,
        className: "bg-amber-50 text-amber-700 ring-amber-100",
    },
    {
        key: "in_progress",
        label: "อยู่ระหว่างประเมิน",
        icon: Clock3,
        className: "bg-violet-50 text-violet-700 ring-violet-100",
    },
    {
        key: "complete",
        label: "ประเมินครบแล้ว",
        icon: CircleCheckBig,
        className: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    },
];

export default function ReportSummary({ summary = {} }) {
    return (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => {
                const Icon = card.icon;

                return (
                    <div
                        key={card.key}
                        className={`rounded-2xl p-4 ring-1 ${card.className}`}
                    >
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <div className="text-sm font-medium opacity-80">
                                    {card.label}
                                </div>
                                <div className="mt-1 text-2xl font-bold">
                                    {Number(summary?.[card.key] || 0).toLocaleString(
                                        "th-TH"
                                    )}
                                </div>
                            </div>
                            <Icon size={24} />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
