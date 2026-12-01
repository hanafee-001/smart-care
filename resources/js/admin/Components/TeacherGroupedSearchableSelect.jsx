import { useEffect, useMemo, useRef, useState } from "react";
import {
    Check as IconCheck,
    ChevronDown as IconChevronDown,
    Search as IconSearch,
    UserRound as IconTeacher,
    X as IconClear,
} from "lucide-react";

export default function TeacherGroupedSearchableSelect({
    label = "ครูผู้สอน",
    value,
    onChange,
    teachers = [],
    error = null,
    placeholder = "-- เลือกครูผู้สอน --",
    searchPlaceholder = "ค้นหาชื่อครู / รหัส / แผนก",
    disabled = false,
}) {
    const wrapperRef = useRef(null);
    const inputRef = useRef(null);

    const [open, setOpen] = useState(false);
    const [keyword, setKeyword] = useState("");

    const selectedTeacher = teachers.find(
        (teacher) => String(teacher.id) === String(value)
    );

    const groupedTeachers = useMemo(() => {
        const q = keyword.trim().toLowerCase();

        const filteredTeachers = teachers.filter((teacher) => {
            const departmentName = getTeacherDepartmentName(teacher);

            const searchableText = [
                teacher.full_name,
                teacher.name,
                teacher.teacher_code,
                teacher.code,
                teacher.email,
                departmentName,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            return !q || searchableText.includes(q);
        });

        const groupMap = new Map();

        filteredTeachers.forEach((teacher) => {
            const departmentName = getTeacherDepartmentName(teacher);

            if (!groupMap.has(departmentName)) {
                groupMap.set(departmentName, []);
            }

            groupMap.get(departmentName).push(teacher);
        });

        return Array.from(groupMap.entries()).map(
            ([departmentName, items]) => ({
                departmentName,
                teachers: items,
            })
        );
    }, [teachers, keyword]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (!wrapperRef.current) return;

            if (!wrapperRef.current.contains(event.target)) {
                closeDropdown();
            }
        }

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    function openDropdown() {
        if (disabled) return;

        setOpen(true);

        requestAnimationFrame(() => {
            inputRef.current?.focus();
        });
    }

    function closeDropdown() {
        setOpen(false);
        setKeyword("");
    }

    function selectTeacher(teacherId) {
        onChange(teacherId);
        closeDropdown();
    }

    function clearTeacher(event) {
        event.stopPropagation();

        onChange("");
        setKeyword("");
        setOpen(false);
    }

    return (
        <div ref={wrapperRef} className="relative">
            {label && (
                <label className="mb-1 block text-sm font-medium text-slate-700">
                    {label}
                </label>
            )}

            <button
                type="button"
                onClick={openDropdown}
                disabled={disabled}
                className={`
                    flex w-full items-center justify-between gap-2
                    rounded-xl border bg-white px-3 py-3 text-left
                    text-sm outline-none transition md:py-2
                    ${
                        error
                            ? "border-red-300 focus:border-red-500"
                            : "border-slate-300 hover:border-blue-400 focus:border-blue-500"
                    }
                    ${
                        disabled
                            ? "cursor-not-allowed bg-slate-50 text-slate-400"
                            : ""
                    }
                `}
            >
                <span
                    className={`min-w-0 truncate ${
                        selectedTeacher ? "text-slate-800" : "text-slate-400"
                    }`}
                >
                    {selectedTeacher
                        ? selectedTeacher.full_name || selectedTeacher.name
                        : placeholder}
                </span>

                <span className="flex shrink-0 items-center gap-1">
                    {selectedTeacher && !disabled && (
                        <span
                            onClick={clearTeacher}
                            className="
                                inline-flex h-6 w-6 items-center justify-center
                                rounded-full text-slate-400 hover:bg-slate-100
                                hover:text-slate-700
                            "
                        >
                            <IconClear size={14} />
                        </span>
                    )}

                    <IconChevronDown
                        size={16}
                        className={`text-slate-400 transition ${
                            open ? "rotate-180" : ""
                        }`}
                    />
                </span>
            </button>

            {error && (
                <p className="mt-1 text-xs text-red-500">
                    {error}
                </p>
            )}

            {open && (
                <div
                    className="
                        absolute left-0 right-0 top-full z-[90] mt-2
                        overflow-hidden rounded-2xl border border-slate-200
                        bg-white shadow-2xl
                    "
                >
                    <div className="border-b p-3">
                        <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
                            <IconSearch
                                size={16}
                                className="shrink-0 text-slate-400"
                            />

                            <input
                                ref={inputRef}
                                value={keyword}
                                onChange={(e) => setKeyword(e.target.value)}
                                placeholder={searchPlaceholder}
                                className="
                                    w-full border-0 bg-transparent
                                    text-sm outline-none
                                    placeholder:text-slate-400
                                "
                            />
                        </div>
                    </div>

                    <div className="max-h-80 overflow-y-auto">
                        {groupedTeachers.length > 0 ? (
                            groupedTeachers.map((group) => (
                                <div key={group.departmentName}>
                                    <div
                                        className="
                                            sticky top-0 z-10 border-y border-slate-100
                                            bg-slate-50 px-3 py-2
                                            text-xs font-bold text-slate-500
                                        "
                                    >
                                        {group.departmentName}
                                    </div>

                                    <div className="p-2">
                                        {group.teachers.map((teacher) => {
                                            const active =
                                                String(teacher.id) ===
                                                String(value);

                                            return (
                                                <button
                                                    key={teacher.id}
                                                    type="button"
                                                    onClick={() =>
                                                        selectTeacher(
                                                            teacher.id
                                                        )
                                                    }
                                                    className={`
                                                        flex w-full items-start justify-between gap-3
                                                        rounded-xl px-3 py-2 text-left text-sm
                                                        ${
                                                            active
                                                                ? "bg-blue-50 text-blue-700"
                                                                : "text-slate-700 hover:bg-slate-50"
                                                        }
                                                    `}
                                                >
                                                    <span className="flex min-w-0 gap-2">
                                                        <span
                                                            className={`
                                                                mt-0.5 flex h-8 w-8 shrink-0
                                                                items-center justify-center rounded-xl
                                                                ${
                                                                    active
                                                                        ? "bg-blue-100 text-blue-700"
                                                                        : "bg-slate-100 text-slate-500"
                                                                }
                                                            `}
                                                        >
                                                            <IconTeacher
                                                                size={16}
                                                            />
                                                        </span>

                                                        <span className="min-w-0">
                                                            <span className="block truncate font-semibold">
                                                                {teacher.full_name ||
                                                                    teacher.name ||
                                                                    "-"}
                                                            </span>

                                                            <span className="block truncate text-xs text-slate-400">
                                                                {formatTeacherSubText(
                                                                    teacher
                                                                )}
                                                            </span>
                                                        </span>
                                                    </span>

                                                    {active && (
                                                        <IconCheck
                                                            size={16}
                                                            className="mt-1 shrink-0"
                                                        />
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="px-3 py-8 text-center text-sm text-slate-400">
                                ไม่พบครูผู้สอน
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

function getTeacherDepartmentName(teacher) {
    return (
        teacher.department?.short_name_th ||
        teacher.department?.name_th ||
        teacher.department_name ||
        teacher.department_short_name_th ||
        teacher.department_short_name ||
        "ไม่ระบุแผนก"
    );
}

function formatTeacherSubText(teacher) {
    const departmentName = getTeacherDepartmentName(teacher);
    const teacherCode = teacher.teacher_code || teacher.code;

    return [departmentName, teacherCode].filter(Boolean).join(" / ");
}