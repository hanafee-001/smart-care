import { Filter, RotateCcw, Search } from "lucide-react";

export default function TrackingFilters({
    data,
    setData,
    departmentOptions = [],
    teamOptions = [],
    statusOptions = [],
    filteredCount = 0,
    onSubmit,
    onClear,
}) {
    return (
        <form
            onSubmit={onSubmit}
            className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
        >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Filter size={18} className="text-slate-500" />
                    <div>
                        <h3 className="font-bold text-slate-800">
                            ค้นหาและกรองสถานะ
                        </h3>
                        <p className="text-xs text-slate-500">
                            พบข้อมูลตามเงื่อนไข {filteredCount} คน
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
                <div className="relative">
                    <Search
                        size={17}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                        type="text"
                        value={data.search}
                        onChange={(event) =>
                            setData((previous) => ({
                                ...previous,
                                search: event.target.value,
                            }))
                        }
                        placeholder="ค้นหาชื่อครู แผนก หรือชุด..."
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                </div>

                <FilterSelect
                    value={data.department_id}
                    onChange={(value) =>
                        setData((previous) => ({
                            ...previous,
                            department_id: value,
                        }))
                    }
                    placeholder="ทุกแผนก"
                    options={departmentOptions}
                />

                <FilterSelect
                    value={data.team_id}
                    onChange={(value) =>
                        setData((previous) => ({
                            ...previous,
                            team_id: value,
                        }))
                    }
                    placeholder="ทุกชุดคณะกรรมการ"
                    options={teamOptions}
                />

                <FilterSelect
                    value={data.status}
                    onChange={(value) =>
                        setData((previous) => ({
                            ...previous,
                            status: value,
                        }))
                    }
                    placeholder="ทุกสถานะ"
                    options={statusOptions.map((option) => ({
                        id: option.value,
                        label: option.label,
                    }))}
                />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                <button
                    type="button"
                    onClick={onClear}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                >
                    <RotateCcw size={15} /> ล้างตัวกรอง
                </button>
                <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
                >
                    <Search size={15} /> ค้นหา
                </button>
            </div>
        </form>
    );
}

function FilterSelect({ value, onChange, placeholder, options }) {
    return (
        <select
            value={value || ""}
            onChange={(event) => onChange(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
            <option value="">{placeholder}</option>
            {options.map((option) => (
                <option key={option.id} value={option.id}>
                    {option.label}
                </option>
            ))}
        </select>
    );
}
