import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";

function SearchableSelect({
    label,
    value,
    onChange,
    options = [],
    placeholder = "ค้นหาและเลือกข้อมูล",
    emptyText = "ไม่พบข้อมูล",
    disabled = false,
    onSearchChange,
    selectedLabel = "",
}) {
    const wrapperRef = useRef(null);
    const [isOpen, setIsOpen] = useState(false);
    const [keyword, setKeyword] = useState("");

    const selectedOption = options.find(
        (option) => String(option.value) === String(value)
    );

    const displayLabel = selectedLabel || selectedOption?.label || "";

    const filteredOptions = useMemo(() => {
        const q = keyword.trim().toLowerCase();

        if (!q) {
            return options;
        }

        return options.filter((option) => {
            return (
                String(option.label || "").toLowerCase().includes(q) ||
                String(option.description || "").toLowerCase().includes(q)
            );
        });
    }, [options, keyword]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(event.target)
            ) {
                setIsOpen(false);
                setKeyword("");
                onSearchChange?.("");
            }
        }

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [onSearchChange]);

    function openDropdown() {
        if (disabled) return;

        setIsOpen(true);
        setKeyword("");
        onSearchChange?.("");
    }

    function clearValue(event) {
        event.stopPropagation();

        onChange("");
        setKeyword("");
        onSearchChange?.("");
        setIsOpen(false);
    }

    function handleKeywordChange(event) {
        const nextKeyword = event.target.value;

        setKeyword(nextKeyword);
        onSearchChange?.(nextKeyword);
    }

    function selectOption(option) {
        if (option.disabled) return;

        onChange(option.value);
        setKeyword("");
        setIsOpen(false);
    }

    return (
        <div ref={wrapperRef} className="relative">
            {label && (
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                    {label}
                </label>
            )}

            <div
                role="button"
                tabIndex={0}
                onClick={openDropdown}
                onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openDropdown();
                    }
                }}
                className={`flex min-h-[44px] w-full items-center gap-2 rounded-xl border bg-white px-3 py-2 text-sm shadow-sm transition ${
                    isOpen
                        ? "border-blue-500 ring-2 ring-blue-100"
                        : "border-slate-300"
                } ${
                    disabled
                        ? "cursor-not-allowed bg-slate-100 text-slate-400"
                        : "cursor-pointer"
                }`}
            >
                <Search size={16} className="shrink-0 text-slate-400" />

                <div className="min-w-0 flex-1 truncate text-left">
                    {displayLabel ? (
                        <span className="text-slate-700">{displayLabel}</span>
                    ) : (
                        <span className="text-slate-400">{placeholder}</span>
                    )}
                </div>

                {value && !disabled && (
                    <button
                        type="button"
                        onClick={clearValue}
                        className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X size={14} />
                    </button>
                )}

                <ChevronDown
                    size={16}
                    className={`shrink-0 text-slate-400 transition ${
                        isOpen ? "rotate-180" : ""
                    }`}
                />
            </div>

            {isOpen && !disabled && (
                <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                    <div className="border-b border-slate-100 p-2">
                        <input
                            type="text"
                            value={keyword}
                            onChange={handleKeywordChange}
                            autoFocus
                            placeholder={placeholder}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div className="max-h-64 overflow-y-auto p-1">
                        {filteredOptions.length === 0 && (
                            <div className="px-3 py-4 text-center text-sm text-slate-400">
                                {emptyText}
                            </div>
                        )}

                        {filteredOptions.map((option) => {
                            const active =
                                String(option.value) === String(value);

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    disabled={option.disabled}
                                    onClick={() => selectOption(option)}
                                    className={`flex w-full flex-col rounded-lg px-3 py-2 text-left text-sm transition ${
                                        active
                                            ? "bg-blue-50 text-blue-700"
                                            : "text-slate-700 hover:bg-slate-50"
                                    } ${
                                        option.disabled
                                            ? "cursor-not-allowed opacity-45"
                                            : ""
                                    }`}
                                >
                                    <span className="font-medium">
                                        {option.label}
                                    </span>

                                    {option.description && (
                                        <span className="mt-0.5 text-xs text-slate-400">
                                            {option.description}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function GuardianSearch({
    search,
    setSearch,
    students = [],
    programFilter,
    setProgramFilter,
    studentId,
    setStudentId,
    onSearch,
    onClear,
}) {
    const [studentKeyword, setStudentKeyword] = useState("");

    const getGroup = (student) => {
        return student.student_group || student.studentGroup;
    };

    const getLevel = (group) => {
        return group?.education_level || group?.educationLevel;
    };

    const getProgramKey = (group) => {
        const program = group?.program;
        const level = getLevel(group);

        return `${level?.id || "none"}|${program?.id || "none"}`;
    };

    const getProgramLabel = (program) => {
        if (!program) return "-";

        return program.education_level_name
            ? `${program.education_level_name} - ${program.name_th}`
            : program.name_th;
    };

    const getStudentLabel = (student) => {
        if (!student) return "";

        const group = getGroup(student);

        return `${student.student_code || "-"} - ${student.full_name || ""}${
            group ? ` (${group.short_name_th || group.name_th})` : ""
        }`;
    };

    const getStudentDescription = (student) => {
        const group = getGroup(student);
        const level = getLevel(group);
        const program = group?.program;

        return [
            level?.short_name_th || level?.name_th,
            group?.short_name_th || group?.name_th,
            program?.name_th,
        ]
            .filter(Boolean)
            .join(" | ");
    };

    const selectedStudent = useMemo(() => {
        if (!studentId) return null;

        return students.find(
            (student) => String(student.id) === String(studentId)
        );
    }, [students, studentId]);

    const programOptions = useMemo(() => {
        const map = new Map();

        students.forEach((student) => {
            const group = getGroup(student);
            const program = group?.program;
            const level = getLevel(group);

            if (!program) return;

            const key = getProgramKey(group);

            map.set(key, {
                value: key,
                label: getProgramLabel({
                    id: program.id,
                    name_th: program.name_th,
                    education_level_name:
                        level?.short_name_th || level?.name_th || "",
                }),
                description: program.short_name_th || "",
            });
        });

        return [...map.values()].sort((a, b) =>
            a.label.localeCompare(b.label, "th")
        );
    }, [students]);

    const studentOptions = useMemo(() => {
        const keyword = studentKeyword.trim().toLowerCase();

        return students
            .filter((student) => {
                const group = getGroup(student);

                if (programFilter && getProgramKey(group) !== programFilter) {
                    return false;
                }

                if (!programFilter && !keyword) {
                    return String(student.id) === String(studentId);
                }

                if (!keyword) {
                    return true;
                }

                return (
                    student.student_code?.toLowerCase().includes(keyword) ||
                    student.full_name?.toLowerCase().includes(keyword) ||
                    student.first_name?.toLowerCase().includes(keyword) ||
                    student.last_name?.toLowerCase().includes(keyword)
                );
            })
            .map((student) => ({
                value: student.id,
                label: getStudentLabel(student),
                description: getStudentDescription(student),
            }));
    }, [students, programFilter, studentKeyword, studentId]);

    function handleProgramChange(value) {
        setProgramFilter(value);
        setStudentId("");
        setStudentKeyword("");
    }

    function handleStudentChange(value) {
        setStudentId(value);
    }

    function clearAll() {
        setSearch("");
        setProgramFilter("");
        setStudentId("");
        setStudentKeyword("");
        onClear();
    }

    return (
        <form onSubmit={onSearch} className="mb-4 space-y-4">
            <div className="grid gap-3 xl:grid-cols-[1.1fr_1.1fr_1.6fr_auto] xl:items-end">
                <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                        ค้นหาผู้ปกครอง
                    </label>

                    <div className="relative">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="ค้นหาชื่อ เบอร์โทร อีเมล หรือเลขบัตร"
                            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                        />
                    </div>
                </div>

                <SearchableSelect
                    label="ค้นหาจากสาขาวิชา"
                    value={programFilter}
                    onChange={handleProgramChange}
                    options={programOptions}
                    placeholder="ค้นหา/เลือกสาขาวิชา"
                    emptyText="ไม่พบสาขาวิชา"
                />

                <SearchableSelect
                    label="ค้นหาจากนักเรียน"
                    value={studentId}
                    selectedLabel={
                        selectedStudent ? getStudentLabel(selectedStudent) : ""
                    }
                    onChange={handleStudentChange}
                    options={studentOptions}
                    onSearchChange={setStudentKeyword}
                    placeholder={
                        programFilter
                            ? "ค้นหา/เลือกนักเรียนในสาขา"
                            : "พิมพ์รหัสหรือชื่อนักเรียน"
                    }
                    emptyText={
                        programFilter
                            ? "ไม่พบนักเรียนในสาขานี้"
                            : "พิมพ์รหัสหรือชื่อนักเรียนเพื่อค้นหา"
                    }
                />

                <div className="flex gap-2">
                    <button
                        type="submit"
                        className="min-h-[44px] rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                    >
                        ค้นหา
                    </button>

                    <button
                        type="button"
                        onClick={clearAll}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-200"
                    >
                        <X size={16} />
                        ล้าง
                    </button>
                </div>
            </div>
        </form>
    );
}