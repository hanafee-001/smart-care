import {
    BadgeCheck,
    CircleDashed,
    ClipboardClock,
    FileWarning,
    Send,
    UsersRound,
} from "lucide-react";

export default function TrackingSummary({
    summary,
    activeStatus,
    onSelectStatus,
}) {
    const cards = [
        {
            key: "all",
            label: "ครูที่จัดสรร",
            value: summary?.total || 0,
            description: "ทั้งหมดในรอบ",
            icon: UsersRound,
            className: "border-blue-200 bg-blue-50 text-blue-700",
            status: "",
        },
        {
            key: "not_submitted",
            label: "ยังไม่เริ่มส่ง",
            value: summary?.not_submitted || 0,
            description: "ยังไม่มีข้อมูล",
            icon: CircleDashed,
            className: "border-slate-200 bg-slate-50 text-slate-700",
            status: "not_submitted",
        },
        {
            key: "draft",
            label: "ร่าง / ส่งกลับ",
            value: (summary?.draft || 0) + (summary?.returned || 0),
            description: "ครูต้องดำเนินการ",
            icon: FileWarning,
            className: "border-amber-200 bg-amber-50 text-amber-700",
            status: "needs_action",
        },
        {
            key: "review",
            label: "รอตรวจ / ประเมิน",
            value: summary?.waiting_review || 0,
            description: "ส่งข้อมูลแล้ว",
            icon: ClipboardClock,
            className: "border-indigo-200 bg-indigo-50 text-indigo-700",
            status: "under_review_all",
        },
        {
            key: "evaluated",
            label: "ประเมินครบ",
            value: summary?.evaluation_complete || 0,
            description: "รวมรับรองแล้ว",
            icon: BadgeCheck,
            className: "border-emerald-200 bg-emerald-50 text-emerald-700",
            status: "completed_all",
        },
        {
            key: "released",
            label: "เผยแพร่ผลแล้ว",
            value: summary?.released || 0,
            description: "ครูดูผลได้",
            icon: Send,
            className: "border-teal-200 bg-teal-50 text-teal-700",
            status: "released",
        },
    ];

    return (
        <section className="space-y-3">
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-6">
                {cards.map((card) => {
                    const Icon = card.icon;
                    const active = activeStatus === card.status;

                    return (
                        <button
                            key={card.key}
                            type="button"
                            onClick={() => onSelectStatus(card.status)}
                            className={`rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-sm ${card.className} ${
                                active
                                    ? "ring-2 ring-blue-400 ring-offset-2"
                                    : ""
                            }`}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <Icon size={20} />
                                <span className="text-2xl font-black">
                                    {card.value}
                                </span>
                            </div>
                            <div className="mt-3 text-sm font-bold">
                                {card.label}
                            </div>
                            <div className="mt-0.5 text-xs opacity-75">
                                {card.description}
                            </div>
                        </button>
                    );
                })}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="text-sm font-bold text-slate-700">
                            ความคืบหน้าการประเมินทั้งหมด
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                            ส่งแล้ว {summary?.submitted_evaluations || 0} จาก {summary?.required_evaluations || 0} แบบประเมิน
                            {summary?.cancelled_evaluations > 0
                                ? ` · ยกเว้น ${summary.cancelled_evaluations} รายการ`
                                : ""}
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="h-2.5 w-40 overflow-hidden rounded-full bg-slate-200 sm:w-56">
                            <div
                                className="h-full rounded-full bg-emerald-500 transition-all"
                                style={{
                                    width: `${summary?.evaluation_progress_percent || 0}%`,
                                }}
                            />
                        </div>
                        <span className="text-sm font-black text-emerald-700">
                            {summary?.evaluation_progress_percent || 0}%
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
}
