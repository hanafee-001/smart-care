export default function InputField({
    label,
    type = "text",
    value,
    onChange,
    error,
    placeholder = "",
    required = false,
}) {
    return (
        <div>
            <label className="text-sm font-medium text-slate-700">
                {label}
                {required && <span className="text-red-500"> *</span>}
            </label>

            <input
                type={type}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
            />

            {error && (
                <p className="mt-1 text-xs text-red-600">
                    {error}
                </p>
            )}
        </div>
    );
}