import { useMemo, useState } from "react";
import { ChevronDown, Search, X as CloseIcon } from "lucide-react";

export default function GroupSearch({
    search,
    setSearch,
    departmentId,
    setDepartmentId,
    departments = [],
    onSubmit,
}) {
    const [departmentSearch, setDepartmentSearch] = useState("");
    const [departmentDropdownOpen, setDepartmentDropdownOpen] = useState(false);

    const departmentLabel = (department) => {
        if (!department) return "ทุกแผนกวิชา";

        if (department.short_name_th) {
            return `${department.short_name_th} - ${department.name_th}`;
        }

        return department.name_th || "ไม่ระบุชื่อแผนก";
    };

    const selectedDepartment = useMemo(() => {
        return departments.find(
            (department) => String(department.id) === String(departmentId)
        );
    }, [departments, departmentId]);

    const filteredDepartments = useMemo(() => {
        const keyword = departmentSearch.trim().toLowerCase();

        if (!keyword) return departments;

        return departments.filter((department) =>
            departmentLabel(department).toLowerCase().includes(keyword)
        );
    }, [departments, departmentSearch]);

    const clearFilters = () => {
        setSearch("");
        setDepartmentId("");
        setDepartmentSearch("");
    };

    return (
        <form onSubmit={onSubmit} className="mb-5 space-y-3">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
                <div className="relative">
                    <button
                        type="button"
                        onClick={() =>
                            setDepartmentDropdownOpen((value) => !value)
                        }
                        className="
                            flex w-full items-center justify-between rounded-xl
                            border border-slate-200 bg-white px-3 py-2
                            text-left text-sm text-slate-700 outline-none
                            hover:border-blue-300 focus:border-blue-500
                            focus:ring-2 focus:ring-blue-100
                        "
                    >
                        <span className="truncate">
                            {selectedDepartment
                                ? departmentLabel(selectedDepartment)
                                : "ทุกแผนกวิชา"}
                        </span>

                        <ChevronDown
                            size={17}
                            className="shrink-0 text-slate-400"
                        />
                    </button>

                    {departmentDropdownOpen && (
                        <div
                            className="
                                absolute z-30 mt-2 w-full rounded-2xl
                                border border-slate-200 bg-white p-2
                                shadow-2xl
                            "
                        >
                            <div className="relative">
                                <Search
                                    size={16}
                                    className="
                                        absolute left-3 top-1/2
                                        -translate-y-1/2 text-slate-400
                                    "
                                />

                                <input
                                    type="text"
                                    value={departmentSearch}
                                    onChange={(e) =>
                                        setDepartmentSearch(e.target.value)
                                    }
                                    placeholder="ค้นหาแผนกวิชา..."
                                    className="
                                        w-full rounded-xl border border-slate-200
                                        py-2 pl-9 pr-3 text-sm outline-none
                                        focus:border-blue-500
                                        focus:ring-2 focus:ring-blue-100
                                    "
                                />
                            </div>

                            <div className="mt-2 max-h-64 overflow-y-auto">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDepartmentId("");
                                        setDepartmentSearch("");
                                        setDepartmentDropdownOpen(false);
                                    }}
                                    className={`
                                        w-full rounded-xl px-3 py-2 text-left
                                        text-sm hover:bg-slate-50
                                        ${
                                            !departmentId
                                                ? "bg-blue-50 font-semibold text-blue-700"
                                                : "text-slate-700"
                                        }
                                    `}
                                >
                                    ทุกแผนกวิชา
                                </button>

                                {filteredDepartments.map((department) => (
                                    <button
                                        key={department.id}
                                        type="button"
                                        onClick={() => {
                                            setDepartmentId(
                                                String(department.id)
                                            );
                                            setDepartmentSearch("");
                                            setDepartmentDropdownOpen(false);
                                        }}
                                        className={`
                                            w-full rounded-xl px-3 py-2
                                            text-left text-sm hover:bg-slate-50
                                            ${
                                                String(departmentId) ===
                                                String(department.id)
                                                    ? "bg-blue-50 font-semibold text-blue-700"
                                                    : "text-slate-700"
                                            }
                                        `}
                                    >
                                        {departmentLabel(department)}
                                    </button>
                                ))}

                                {filteredDepartments.length === 0 && (
                                    <div className="px-3 py-4 text-center text-sm text-slate-400">
                                        ไม่พบแผนกวิชา
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className="relative">
                    <Search
                        size={17}
                        className="
                            absolute left-3 top-1/2
                            -translate-y-1/2 text-slate-400
                        "
                    />

                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="ค้นหารหัสกลุ่ม / ห้อง / สาขาวิชา / ระดับการศึกษา"
                        className="
                            w-full rounded-xl border border-slate-200
                            py-2 pl-9 pr-9 text-sm outline-none
                            focus:border-blue-500 focus:ring-2
                            focus:ring-blue-100
                        "
                    />

                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch("")}
                            className="
                                absolute right-3 top-1/2
                                -translate-y-1/2 text-slate-400
                                hover:text-slate-600
                            "
                        >
                            <CloseIcon size={16} />
                        </button>
                    )}
                </div>

                <button
                    type="submit"
                    className="
                        rounded-xl bg-slate-800 px-4 py-2 text-sm
                        font-semibold text-white hover:bg-slate-700
                    "
                >
                    ค้นหา
                </button>

                <button
                    type="button"
                    onClick={clearFilters}
                    className="
                        rounded-xl bg-slate-100 px-4 py-2 text-sm
                        font-semibold text-slate-700 hover:bg-slate-200
                    "
                >
                    ล้าง
                </button>
            </div>
        </form>
    );
}