export default function SelectField({
    label,
    value,
    onChange,
    error,
    required = false,
    children,
}) {
    return (
        <div>
            <label className="text-sm font-medium text-slate-700">
                {label}
                {required && <span className="ml-1 text-red-500">*</span>}
            </label>

            <select
                value={value}
                onChange={onChange}
                className={`mt-1 w-full rounded-xl border px-4 py-2 text-sm outline-none transition ${
                    error
                        ? "border-red-300 focus:border-red-500"
                        : "border-slate-200 focus:border-blue-500"
                }`}
            >
                {children}
            </select>

            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
    );
}