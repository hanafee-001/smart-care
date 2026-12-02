const STYLES = {
    pending: "bg-slate-100 text-slate-600 ring-slate-200",
    draft: "bg-amber-50 text-amber-700 ring-amber-200",
    submitted: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    tracking: "bg-sky-50 text-sky-700 ring-sky-200",
    cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
};

export default function EvaluationStatusBadge({ status, label }) {
    const style = STYLES[status] || STYLES.pending;

    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-black ring-1 ring-inset ${style}`}
        >
            {label || "ยังไม่เริ่ม"}
        </span>
    );
}
