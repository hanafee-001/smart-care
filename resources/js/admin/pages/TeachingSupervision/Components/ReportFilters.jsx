import { RotateCcw, Search } from "lucide-react";

export default function ReportFilters({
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
            className="rounded-2xl border border-slate-200 bg-white p-4"
        >
            <div className="grid gap-3 lg:grid-cols-12 lg:items-end">
                <div className="lg:col-span-4">
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        ค้นหา
                    </label>
                    <input
                        type="text"
                        value={data.search}
                        onChange={(event) =>
                            setData((current) => ({
                                ...current,
                                search: event.target.value,
                            }))
                        }
                        placeholder="ค้นหาชื่อครู แผนก หรือชุดกรรมการ"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                </div>

                <div className="lg:col-span-2">
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        แผนกวิชา
                    </label>
                    <select
                        value={data.department_id}
                        onChange={(event) =>
                            setData((current) => ({
                                ...current,
                                department_id: event.target.value,
                            }))
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                        <option value="">ทุกแผนก</option>
                        {departmentOptions.map((department) => (
                            <option key={department.id} value={department.id}>
                                {department.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="lg:col-span-2">
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        ชุดกรรมการ
                    </label>
                    <select
                        value={data.team_id}
                        onChange={(event) =>
                            setData((current) => ({
                                ...current,
                                team_id: event.target.value,
                            }))
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                        <option value="">ทุกชุด</option>
                        {teamOptions.map((team) => (
                            <option key={team.id} value={team.id}>
                                {team.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="lg:col-span-2">
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        สถานะคะแนน
                    </label>
                    <select
                        value={data.status}
                        onChange={(event) =>
                            setData((current) => ({
                                ...current,
                                status: event.target.value,
                            }))
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                        <option value="">ทุกสถานะ</option>
                        {statusOptions.map((status) => (
                            <option key={status.value} value={status.value}>
                                {status.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex gap-2 lg:col-span-2">
                    <button
                        type="submit"
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-800 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-900"
                    >
                        <Search size={17} />
                        ค้นหา
                    </button>
                    <button
                        type="button"
                        onClick={onClear}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-200"
                    >
                        <RotateCcw size={17} />
                        ล้าง
                    </button>
                </div>
            </div>

            <div className="mt-3 text-xs text-slate-500">
                พบข้อมูลตามตัวกรอง {filteredCount.toLocaleString("th-TH")} คน
            </div>
        </form>
    );
}
