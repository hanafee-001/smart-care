export default function AcademicYearSearch({ search, setSearch, onSubmit }) {
    return (
        <form
            onSubmit={onSubmit}
            className="mb-5 grid grid-cols-1 gap-2 md:flex"
        >
            <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาปีการศึกษา เช่น 2568 หรือ 2025"
                className="
                    w-full rounded-xl border border-slate-200
                    px-4 py-3 text-sm outline-none
                    focus:border-blue-500 md:py-2
                "
            />

            <button
                type="submit"
                className="
                    rounded-xl bg-slate-800 px-4 py-3
                    text-sm font-semibold text-white
                    hover:bg-slate-700 md:py-2
                "
            >
                ค้นหา
            </button>
        </form>
    );
}