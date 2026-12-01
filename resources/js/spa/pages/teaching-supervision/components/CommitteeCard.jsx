import { ShieldCheck, UserRound } from "lucide-react";

const ROLE_CLASSES = {
    chair: "bg-violet-100 text-violet-700",
    member: "bg-blue-100 text-blue-700",
    secretary: "bg-amber-100 text-amber-800",
};

export default function CommitteeCard({ team }) {
    return (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
                <div className="rounded-2xl bg-violet-100 p-3 text-violet-700">
                    <ShieldCheck size={22} />
                </div>
                <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                        ชุดคณะกรรมการ
                    </p>
                    <h2 className="mt-1 text-lg font-black text-slate-800">
                        {team?.name || "ยังไม่ได้กำหนดชุดคณะกรรมการ"}
                    </h2>
                    {team?.description ? (
                        <p className="mt-1 text-sm text-slate-500">
                            {team.description}
                        </p>
                    ) : null}
                </div>
            </div>

            <div className="mt-4 space-y-2">
                {(team?.members || []).map((member) => (
                    <div
                        key={member.id}
                        className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3"
                    >
                        <div className="rounded-xl bg-white p-2 text-slate-500 shadow-sm">
                            <UserRound size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-slate-800">
                                    {member.name}
                                </p>
                                <span
                                    className={`rounded-full px-2.5 py-1 text-[11px] font-black ${
                                        ROLE_CLASSES[member.member_role] ||
                                        "bg-slate-100 text-slate-600"
                                    }`}
                                >
                                    {member.member_role_label}
                                </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                                {[member.position_label, member.department_name]
                                    .filter(Boolean)
                                    .join(" · ") || "-"}
                            </p>
                        </div>
                    </div>
                ))}

                {!team?.members?.length ? (
                    <div className="rounded-2xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
                        ยังไม่มีรายชื่อคณะกรรมการในชุดนี้
                    </div>
                ) : null}
            </div>
        </section>
    );
}
