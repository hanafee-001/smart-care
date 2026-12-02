export default function AssignmentCycleSelector({
    cycles = [],
    selectedCycle,
    onCycleChange,
}) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <label className="mb-1 block text-sm font-semibold text-slate-700">
                รอบนิเทศ
            </label>

            <select
                value={selectedCycle?.id || ""}
                onChange={(event) => onCycleChange(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
                {!cycles.length && (
                    <option value="">ยังไม่มีรอบนิเทศ</option>
                )}

                {cycles.map((cycle) => (
                    <option key={cycle.id} value={cycle.id}>
                        {cycle.label} · {cycle.status_label}
                    </option>
                ))}
            </select>
        </div>
    );
}
