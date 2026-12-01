export default function SelectField({
    label,
    value,
    onChange,
    error,
    children,
    required = false,
}) {
    return (
        <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
                {label}
                {required && <span className="text-red-500"> *</span>}
            </label>

            <select
                value={value}
                onChange={onChange}
                className={`w-full rounded-xl border text-sm focus:ring-blue-500 ${
                    error
                        ? "border-red-300 focus:border-red-500"
                        : "border-gray-300 focus:border-blue-500"
                }`}
            >
                {children}
            </select>

            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
    );
}