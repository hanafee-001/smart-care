import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Search, X as CloseIcon } from "lucide-react";

export default function AdvisorSelector({
    teachers = [],
    data,
    setData,
    errors,
}) {
    const [teacherSearch, setTeacherSearch] = useState("");
    const [departmentSearch, setDepartmentSearch] = useState("");
    const [selectedDepartmentId, setSelectedDepartmentId] = useState("");
    const [departmentDropdownOpen, setDepartmentDropdownOpen] = useState(false);

    useEffect(() => {
        setSelectedDepartmentId(
            data.department_id ? String(data.department_id) : ""
        );
    }, [data.department_id]);

    const teacherName = (teacher) => {
        if (!teacher) return "-";
        if (teacher.full_name) return teacher.full_name;

        return [teacher.prefix, teacher.first_name, teacher.last_name]
            .filter(Boolean)
            .join("");
    };

    const departmentName = (teacher) => {
        const department = teacher.department;

        if (!department) return "ไม่ระบุแผนก";

        if (department.short_name_th) {
            return `${department.short_name_th} - ${department.name_th}`;
        }

        return department.name_th || "ไม่ระบุแผนก";
    };

    const departments = useMemo(() => {
        const map = new Map();

        teachers.forEach((teacher) => {
            const departmentId = teacher.department_id || "none";

            if (!map.has(departmentId)) {
                map.set(departmentId, {
                    id: departmentId,
                    name: departmentName(teacher),
                });
            }
        });

        return Array.from(map.values()).sort((a, b) =>
            a.name.localeCompare(b.name, "th")
        );
    }, [teachers]);

    const selectedDepartment = useMemo(() => {
        return departments.find(
            (department) =>
                String(department.id) === String(selectedDepartmentId)
        );
    }, [departments, selectedDepartmentId]);

    const filteredDepartments = useMemo(() => {
        const keyword = departmentSearch.trim().toLowerCase();

        if (!keyword) return departments;

        return departments.filter((department) =>
            department.name.toLowerCase().includes(keyword)
        );
    }, [departments, departmentSearch]);

    const toggleAdvisor = (teacherId) => {
        const id = String(teacherId);
        const currentAdvisorIds = data.advisor_ids || [];

        if (currentAdvisorIds.includes(id)) {
            const nextAdvisorIds = currentAdvisorIds.filter(
                (advisorId) => advisorId !== id
            );

            setData({
                ...data,
                advisor_ids: nextAdvisorIds,
                primary_advisor_id:
                    String(data.primary_advisor_id || "") === id
                        ? ""
                        : data.primary_advisor_id,
            });

            return;
        }

        setData({
            ...data,
            advisor_ids: [...currentAdvisorIds, id],
            primary_advisor_id: data.primary_advisor_id || id,
        });
    };

    const filteredTeachers = useMemo(() => {
        const keyword = teacherSearch.trim().toLowerCase();

        return teachers.filter((teacher) => {
            const matchDepartment =
                !selectedDepartmentId ||
                String(teacher.department_id || "none") ===
                    String(selectedDepartmentId);

            const name = teacherName(teacher).toLowerCase();
            const department = departmentName(teacher).toLowerCase();

            const matchKeyword =
                !keyword ||
                name.includes(keyword) ||
                department.includes(keyword);

            return matchDepartment && matchKeyword;
        });
    }, [teachers, teacherSearch, selectedDepartmentId]);

    const groupedTeachers = useMemo(() => {
        return filteredTeachers.reduce((groups, teacher) => {
            const key = teacher.department_id || "none";
            const label = departmentName(teacher);

            if (!groups[key]) {
                groups[key] = {
                    key,
                    label,
                    teachers: [],
                };
            }

            groups[key].teachers.push(teacher);

            return groups;
        }, {});
    }, [filteredTeachers]);

    const selectedTeachers = useMemo(() => {
        const advisorIds = data.advisor_ids || [];

        return teachers.filter((teacher) =>
            advisorIds.includes(String(teacher.id))
        );
    }, [teachers, data.advisor_ids]);

    const groupItems = Object.values(groupedTeachers);

    return (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-col gap-4">
                <div>
                    <label className="text-sm font-semibold text-slate-800">
                        ครูที่ปรึกษา
                    </label>
                    <p className="mt-1 text-xs text-slate-500">
                        ระบบจะแสดงครูตามแผนกของกลุ่มเรียนเป็นค่าเริ่มต้น แต่สามารถเลือกครูจากแผนกอื่นได้
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="relative">
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                            กรองแผนกของครูที่ปรึกษา
                        </label>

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
                                    ? selectedDepartment.name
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
                                            setSelectedDepartmentId("");
                                            setDepartmentSearch("");
                                            setDepartmentDropdownOpen(false);
                                        }}
                                        className={`
                                            w-full rounded-xl px-3 py-2 text-left
                                            text-sm hover:bg-slate-50
                                            ${
                                                !selectedDepartmentId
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
                                                setSelectedDepartmentId(
                                                    String(department.id)
                                                );
                                                setDepartmentSearch("");
                                                setDepartmentDropdownOpen(
                                                    false
                                                );
                                            }}
                                            className={`
                                                w-full rounded-xl px-3 py-2
                                                text-left text-sm hover:bg-slate-50
                                                ${
                                                    String(
                                                        selectedDepartmentId
                                                    ) === String(department.id)
                                                        ? "bg-blue-50 font-semibold text-blue-700"
                                                        : "text-slate-700"
                                                }
                                            `}
                                        >
                                            {department.name}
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

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                            ค้นหาครู
                        </label>

                        <div className="relative">
                            <Search
                                size={17}
                                className="
                                    absolute left-3 top-1/2
                                    -translate-y-1/2 text-slate-400
                                "
                            />

                            <input
                                type="text"
                                value={teacherSearch}
                                onChange={(e) =>
                                    setTeacherSearch(e.target.value)
                                }
                                placeholder="ค้นหาชื่อครูหรือแผนก..."
                                className="
                                    w-full rounded-xl border border-slate-200
                                    bg-white py-2 pl-9 pr-9 text-sm outline-none
                                    focus:border-blue-500
                                    focus:ring-2 focus:ring-blue-100
                                "
                            />

                            {teacherSearch && (
                                <button
                                    type="button"
                                    onClick={() => setTeacherSearch("")}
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
                    </div>
                </div>

                {(selectedDepartmentId || teacherSearch) && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>ผลลัพธ์ {filteredTeachers.length} คน</span>

                        {selectedDepartmentId && (
                            <button
                                type="button"
                                onClick={() => setSelectedDepartmentId("")}
                                className="
                                    rounded-full bg-slate-200 px-3 py-1
                                    font-medium text-slate-700
                                    hover:bg-slate-300
                                "
                            >
                                แสดงทุกแผนก
                            </button>
                        )}

                        {teacherSearch && (
                            <button
                                type="button"
                                onClick={() => setTeacherSearch("")}
                                className="
                                    rounded-full bg-slate-200 px-3 py-1
                                    font-medium text-slate-700
                                    hover:bg-slate-300
                                "
                            >
                                ล้างคำค้นหา
                            </button>
                        )}
                    </div>
                )}
            </div>

            {selectedTeachers.length > 0 && (
                <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2">
                    <div className="mb-2 text-xs font-semibold text-blue-700">
                        ครูที่เลือกแล้ว
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {selectedTeachers.map((teacher) => {
                            const id = String(teacher.id);
                            const isPrimary =
                                String(data.primary_advisor_id || "") === id;

                            return (
                                <span
                                    key={teacher.id}
                                    className="
                                        inline-flex items-center gap-1 rounded-full
                                        bg-white px-3 py-1 text-xs font-medium
                                        text-slate-700 shadow-sm
                                    "
                                >
                                    {teacherName(teacher)}

                                    {isPrimary && (
                                        <span
                                            className="
                                                rounded-full bg-blue-600 px-2
                                                py-0.5 text-[10px] text-white
                                            "
                                        >
                                            หลัก
                                        </span>
                                    )}
                                </span>
                            );
                        })}
                    </div>
                </div>
            )}

            <div className="mt-4 max-h-[360px] space-y-4 overflow-y-auto pr-1">
                {groupItems.length === 0 && (
                    <div
                        className="
                            rounded-xl border border-dashed border-slate-300
                            bg-white px-4 py-6 text-center text-sm
                            text-slate-500
                        "
                    >
                        ไม่พบรายชื่อครูที่ตรงกับเงื่อนไข
                    </div>
                )}

                {groupItems.map((group) => (
                    <div
                        key={group.key}
                        className="
                            overflow-hidden rounded-2xl border
                            border-slate-200 bg-white
                        "
                    >
                        <div className="border-b border-slate-100 bg-slate-100 px-4 py-2">
                            <div className="text-sm font-bold text-slate-700">
                                {group.label}
                            </div>
                            <div className="text-xs text-slate-500">
                                {group.teachers.length} คน
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2 p-3 md:grid-cols-2">
                            {group.teachers.map((teacher) => {
                                const id = String(teacher.id);
                                const checked = (
                                    data.advisor_ids || []
                                ).includes(id);
                                const isPrimary =
                                    String(data.primary_advisor_id || "") === id;

                                return (
                                    <div
                                        key={teacher.id}
                                        className={`
                                            rounded-xl border px-3 py-2 transition
                                            ${
                                                checked
                                                    ? "border-blue-300 bg-blue-50"
                                                    : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50"
                                            }
                                        `}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() =>
                                                        toggleAdvisor(id)
                                                    }
                                                    className="
                                                        mt-0.5 h-4 w-4 rounded
                                                        border-slate-300 text-blue-600
                                                        focus:ring-blue-500
                                                    "
                                                />

                                                <span>
                                                    <span className="block font-medium">
                                                        {teacherName(teacher)}
                                                    </span>
                                                    <span className="block text-xs text-slate-400">
                                                        {departmentName(teacher)}
                                                    </span>
                                                </span>
                                            </label>

                                            {checked && (
                                                <label
                                                    className="
                                                        flex shrink-0 cursor-pointer
                                                        items-center gap-1 rounded-full
                                                        bg-white px-2 py-1 text-xs
                                                        text-slate-600 shadow-sm
                                                    "
                                                >
                                                    <input
                                                        type="radio"
                                                        name="primary_advisor_id"
                                                        checked={isPrimary}
                                                        onChange={() =>
                                                            setData(
                                                                "primary_advisor_id",
                                                                id
                                                            )
                                                        }
                                                        className="
                                                            h-3.5 w-3.5
                                                            border-slate-300
                                                            text-blue-600
                                                            focus:ring-blue-500
                                                        "
                                                    />
                                                    หลัก
                                                </label>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            {errors.advisor_ids && (
                <p className="mt-2 text-xs text-red-600">
                    {errors.advisor_ids}
                </p>
            )}

            {errors.primary_advisor_id && (
                <p className="mt-2 text-xs text-red-600">
                    {errors.primary_advisor_id}
                </p>
            )}
        </div>
    );
}