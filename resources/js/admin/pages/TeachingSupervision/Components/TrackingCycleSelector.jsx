import { CalendarRange, Clock3 } from "lucide-react";

export default function TrackingCycleSelector({
    cycles = [],
    selectedCycle,
    onCycleChange,
}) {
    return (
        <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                        <CalendarRange size={21} />
                    </div>
                    <div className="min-w-0">
                        <h2 className="font-bold text-slate-800">
                            รอบนิเทศที่ติดตาม
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                            เลือกรอบเพื่อดูสถานะครูและความคืบหน้าของคณะกรรมการ
                        </p>
                    </div>
                </div>

                <select
                    value={selectedCycle?.id || ""}
                    onChange={(event) => onCycleChange(event.target.value)}
                    className="w-full rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 lg:max-w-xl"
                >
                    <option value="">-- เลือกรอบนิเทศ --</option>
                    {cycles.map((cycle) => (
                        <option key={cycle.id} value={cycle.id}>
                            {cycle.label} — {cycle.assignments_count || 0} คน
                        </option>
                    ))}
                </select>
            </div>

            {selectedCycle && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="rounded-full bg-white px-3 py-1 font-semibold ring-1 ring-blue-100">
                        {selectedCycle.academic_term_label}
                    </span>
                    <span className="rounded-full bg-white px-3 py-1 font-semibold ring-1 ring-blue-100">
                        สถานะ {selectedCycle.status_label}
                    </span>
                    {selectedCycle.submission_end_date && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-semibold ring-1 ring-blue-100">
                            <Clock3 size={13} /> ส่งข้อมูลถึง {selectedCycle.submission_end_date}
                        </span>
                    )}
                    {selectedCycle.evaluation_end_date && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-semibold ring-1 ring-blue-100">
                            <Clock3 size={13} /> ประเมินถึง {selectedCycle.evaluation_end_date}
                        </span>
                    )}
                </div>
            )}
        </section>
    );
}
