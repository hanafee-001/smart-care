import { UsersRound } from "lucide-react";

export default function TrackingTeamProgress({ teams = [] }) {
    if (!teams.length) return null;

    return (
        <section>
            <div className="mb-3">
                <h3 className="font-bold text-slate-800">ความคืบหน้าตามชุด</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                    เปรียบเทียบภาระงานและสถานะของแต่ละชุดคณะกรรมการ
                </p>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3">
                {teams.map((team) => (
                    <article
                        key={team.id}
                        className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                                    <UsersRound size={19} />
                                </div>
                                <div className="min-w-0">
                                    <h4 className="truncate font-bold text-slate-800">
                                        {team.name}
                                    </h4>
                                    <p className="text-xs text-slate-500">
                                        ครู {team.teachers_count} คน
                                    </p>
                                </div>
                            </div>
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-700">
                                {team.evaluation_progress_percent}%
                            </span>
                        </div>

                        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                                className="h-full rounded-full bg-emerald-500"
                                style={{
                                    width: `${team.evaluation_progress_percent}%`,
                                }}
                            />
                        </div>

                        <div className="mt-3 grid grid-cols-4 gap-2 text-center text-[11px]">
                            <Metric
                                label="ยังไม่ส่ง"
                                value={team.not_submitted_count}
                                className="bg-slate-50 text-slate-600"
                            />
                            <Metric
                                label="ต้องแก้"
                                value={team.needs_action_count}
                                className="bg-amber-50 text-amber-700"
                            />
                            <Metric
                                label="กำลังประเมิน"
                                value={team.under_review_count}
                                className="bg-indigo-50 text-indigo-700"
                            />
                            <Metric
                                label="เสร็จแล้ว"
                                value={team.completed_count}
                                className="bg-emerald-50 text-emerald-700"
                            />
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}

function Metric({ label, value, className }) {
    return (
        <div className={`rounded-xl px-2 py-2 ${className}`}>
            <div className="text-base font-black">{value}</div>
            <div className="mt-0.5 truncate font-semibold">{label}</div>
        </div>
    );
}
