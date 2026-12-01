import { Search as SearchIcon } from "lucide-react";

export default function SearchBar({
    value,
    onChange,
    onSubmit,
    placeholder = "ค้นหา...",
    buttonText = "ค้นหา",
    className = "",
}) {
    return (
        <form
            onSubmit={onSubmit}
            className={["flex w-full gap-2 md:w-auto", className].join(" ")}
        >
            <div className="relative w-full md:w-72">
                <SearchIcon
                    size={18}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                    type="text"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={placeholder}
                    className="w-full rounded-2xl border border-violet-100 bg-white px-10 py-2.5 text-sm font-medium text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                />
            </div>

            <button
                type="submit"
                className="rounded-2xl bg-slate-800 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition hover:bg-slate-900"
            >
                {buttonText}
            </button>
        </form>
    );
}