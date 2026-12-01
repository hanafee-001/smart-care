import { RotateCcw, Search } from "lucide-react";
import SearchableSelect from "@/admin/Components/SearchableSelect";

export default function CycleFilters({
    search,
    setSearch,
    academicTermId,
    setAcademicTermId,
    status,
    setStatus,
    academicTerms,
    cycleStatuses,
    onSubmit,
    onReset,
}) {
    return (
        <form
            onSubmit={onSubmit}
            className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(240px,1fr)_minmax(190px,0.7fr)_auto]"
        >
            <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                    ค้นหา
                </label>
                <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="ค้นหาชื่อรอบนิเทศ ปีการศึกษา หรือรายละเอียด"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-500"
                />
            </div>

            <SearchableSelect
                label="ภาคเรียน"
                value={academicTermId}
                onChange={setAcademicTermId}
                options={academicTerms}
                placeholder="ทุกภาคเรียน"
                searchPlaceholder="ค้นหาภาคเรียน..."
                getOptionLabel={(item) => item.label}
                getOptionValue={(item) => item.id}
            />

            <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                    สถานะ
                </label>
                <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-500"
                >
                    <option value="">ทุกสถานะ</option>
                    {cycleStatuses.map((item) => (
                        <option key={item.value} value={item.value}>
                            {item.label}
                        </option>
                    ))}
                </select>
            </div>

            <div className="grid grid-cols-2 gap-2 lg:flex lg:items-end">
                <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
                >
                    <Search size={17} />
                    ค้นหา
                </button>

                <button
                    type="button"
                    onClick={onReset}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-200"
                >
                    <RotateCcw size={17} />
                    ล้าง
                </button>
            </div>
        </form>
    );
}
