export default function ExecutiveSearch({ search, setSearch, onSearch, onClear }) {
    return (
        <form
            onSubmit={onSearch}
            className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
        >
            <div className="flex flex-col gap-3 sm:flex-row">
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ค้นหาชื่อ เลขบัตร เบอร์โทร อีเมล ฝ่าย หรือตำแหน่ง"
                    className="flex-1 rounded-xl border-gray-300 text-sm focus:border-blue-500 focus:ring-blue-500"
                />

                <div className="flex gap-2">
                    <button
                        type="submit"
                        className="rounded-xl bg-gray-800 px-4 py-2 text-sm font-medium text-white hover:bg-gray-900"
                    >
                        ค้นหา
                    </button>

                    <button
                        type="button"
                        onClick={onClear}
                        className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        ล้าง
                    </button>
                </div>
            </div>
        </form>
    );
}