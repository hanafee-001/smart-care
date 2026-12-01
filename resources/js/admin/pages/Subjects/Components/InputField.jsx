export default function InputField({
    label,
    error,
    className = "",
    ...props
}) {
    return (
        <div className={className}>
            {label && (
                <label className="mb-1 block text-sm font-medium text-slate-700">
                    {label}
                </label>
            )}

            <input
                {...props}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />

            {error && (
                <p className="mt-1 text-xs text-red-500">
                    {error}
                </p>
            )}
        </div>
    );
}