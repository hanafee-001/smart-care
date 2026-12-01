const STATUS_CLASSES = {
    not_started: "bg-slate-100 text-slate-600",
    draft: "bg-blue-100 text-blue-700",
    submitted: "bg-violet-100 text-violet-700",
    returned: "bg-amber-100 text-amber-800",
    in_review: "bg-indigo-100 text-indigo-700",
    evaluated: "bg-emerald-100 text-emerald-700",
    approved: "bg-green-100 text-green-700",
    released: "bg-teal-100 text-teal-700",
};

export default function SubmissionStatusBadge({ status, label }) {
    return (
        <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-black ${
                STATUS_CLASSES[status] || STATUS_CLASSES.not_started
            }`}
        >
            {label || "ยังไม่เริ่ม"}
        </span>
    );
}
