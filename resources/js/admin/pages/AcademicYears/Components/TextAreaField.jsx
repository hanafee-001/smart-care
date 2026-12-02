export default function TextAreaField({ label, value, onChange, error }) {
    return (
        <div>
            <label className="text-sm font-medium text-slate-700">
                {label}
            </label>

            <textarea
                value={value}
                onChange={onChange}
                rows="3"
                className={`mt-1 w-full rounded-xl border px-4 py-2 text-sm outline-none transition ${
                    error
                        ? "border-red-300 focus:border-red-500"
                        : "border-slate-200 focus:border-blue-500"
                }`}
            />

            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
    );
}