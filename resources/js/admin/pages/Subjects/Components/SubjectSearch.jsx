import {
    Search as IconSearch,
    RotateCcw as IconReset,
} from "lucide-react";

export default function SubjectSearch({
    search,
    setSearch,
    departmentId,
    setDepartmentId,
    educationLevelId,
    setEducationLevelId,
    vocationalCategoryCode,
    setVocationalCategoryCode,
    subjectType,
    setSubjectType,
    departments = [],
    educationLevels = [],
    vocationalCategories = [],
    curriculumSections = [],
    onSubmit,
    onReset,
}) {
    return (
        <form onSubmit={onSubmit} className="grid gap-3">
            <div className="grid gap-3 md:grid-cols-6">
                <input
                    type="text"
                    value={search}
                    onChange={(event) =>
                        setSearch(event.target.value)
                    }
                    placeholder="ค้นหารหัสวิชา / ชื่อวิชา"
                    className="
                        rounded-xl border border-slate-300
                        px-3 py-3 text-sm outline-none
                        focus:border-blue-500 md:col-span-2 md:py-2
                    "
                />

                <select
                    value={educationLevelId}
                    onChange={(event) =>
                        setEducationLevelId(event.target.value)
                    }
                    className="
                        rounded-xl border border-slate-300
                        px-3 py-3 text-sm outline-none
                        focus:border-blue-500 md:py-2
                    "
                >
                    <option value="">ทุกระดับ</option>

                    {educationLevels.map((level) => (
                        <option key={level.id} value={level.id}>
                            {level.short_name_th
                                ? `${level.short_name_th} - ${level.name_th}`
                                : level.name_th}
                        </option>
                    ))}
                </select>

                <select
                    value={vocationalCategoryCode}
                    onChange={(event) =>
                        setVocationalCategoryCode(
                            event.target.value
                        )
                    }
                    className="
                        rounded-xl border border-slate-300
                        px-3 py-3 text-sm outline-none
                        focus:border-blue-500 md:py-2
                    "
                >
                    <option value="">ทุกประเภทวิชา</option>

                    {vocationalCategories.map((item) => (
                        <option
                            key={item.value}
                            value={item.value}
                        >
                            {item.value} - {item.label}
                        </option>
                    ))}
                </select>

                <select
                    value={subjectType}
                    onChange={(event) =>
                        setSubjectType(event.target.value)
                    }
                    className="
                        rounded-xl border border-slate-300
                        px-3 py-3 text-sm outline-none
                        focus:border-blue-500 md:py-2
                    "
                >
                    <option value="">ทุกหมวดวิชา</option>

                    {curriculumSections.map((item) => (
                        <option
                            key={item.value}
                            value={item.value}
                        >
                            {item.label}
                        </option>
                    ))}
                </select>

                <select
                    value={departmentId}
                    onChange={(event) =>
                        setDepartmentId(event.target.value)
                    }
                    className="
                        rounded-xl border border-slate-300
                        px-3 py-3 text-sm outline-none
                        focus:border-blue-500 md:py-2
                    "
                >
                    <option value="">ทุกแผนกผู้ดูแล</option>

                    {departments.map((department) => (
                        <option
                            key={department.id}
                            value={department.id}
                        >
                            {department.short_name_th
                                ? `${department.short_name_th} - ${department.name_th}`
                                : department.name_th}
                        </option>
                    ))}
                </select>
            </div>

            <div className="grid grid-cols-2 gap-2 md:flex">
                <button
                    type="submit"
                    className="
                        inline-flex items-center justify-center gap-2
                        rounded-xl bg-blue-600 px-4 py-3
                        text-sm font-semibold text-white
                        hover:bg-blue-700 md:py-2
                    "
                >
                    <IconSearch size={16} />
                    ค้นหา
                </button>

                <button
                    type="button"
                    onClick={onReset}
                    className="
                        inline-flex items-center justify-center gap-2
                        rounded-xl bg-slate-100 px-4 py-3
                        text-sm font-semibold text-slate-600
                        hover:bg-slate-200 md:py-2
                    "
                >
                    <IconReset size={16} />
                    ล้างค่า
                </button>
            </div>
        </form>
    );
}
