export default function SearchBar({
    value,
    onChange,
    onSubmit,
    placeholder = "ค้นหา...",
    buttonText = "ค้นหา",
}) {
    return (
        <form onSubmit={onSubmit} className="mb-5 flex gap-2">
            <input
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
            />

            <button
                type="submit"
                className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
            >
                {buttonText}
            </button>
        </form>
    );
}