export default function StatCard({ title, value, description, tone = "slate" }) {
    const toneClasses = {
        slate: "bg-slate-50 text-slate-700",
        blue: "bg-blue-50 text-blue-700",
        green: "bg-green-50 text-green-700",
        amber: "bg-amber-50 text-amber-700",
        red: "bg-red-50 text-red-700",
        violet: "bg-violet-50 text-violet-700",
    };

    return (
        <div className="rounded-2xl bg-white p-4 shadow-xl">
            <div className={`inline-flex rounded-xl px-3 py-1 text-xs font-bold ${toneClasses[tone]}`}>
                {title}
            </div>

            <div className="mt-4 text-3xl font-black text-slate-800">
                {value ?? 0}
            </div>

            {description && (
                <div className="mt-1 text-sm text-slate-500">
                    {description}
                </div>
            )}
        </div>
    );
}