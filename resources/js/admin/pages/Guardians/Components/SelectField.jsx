export default function SelectField({
    label,
    name,
    value,
    onChange,
    error,
    required = false,
    children,
}) {
    return (
        <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
                {label}
                {required && <span className="text-red-500"> *</span>}
            </label>

            <select
                name={name}
                value={value ?? ""}
                onChange={onChange}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
                {children}
            </select>

            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
}