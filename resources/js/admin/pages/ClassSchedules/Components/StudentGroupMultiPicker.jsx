import { useMemo, useState } from "react";
import {
    X as IconX,
    Search as IconSearch,
    Trash2 as IconTrash,
    Check as IconCheck,
    Layers3 as IconLayers,
} from "lucide-react";

export default function StudentGroupMultiPicker({
    value = [],
    onChange,
    studentGroups = [],
    teacherDepartmentId = null,
    error,
}) {
    const [search, setSearch] = useState("");
    const [filterMode, setFilterMode] = useState("all");

    const selectedIds = useMemo(() => value.map((id) => Number(id)), [value]);

    const getEducationLevelOrder = (group) => {
        const level =
            group.educationLevel ||
            group.education_level ||
            group.educationlevel ||
            {};

        const sortOrder = Number(level.sort_order);

        if (sortOrder > 0) {
            return sortOrder;
        }

        const label = `${level.short_name_th || ""} ${level.name_th || ""} ${
            group.short_name_th || ""
        } ${group.name_th || ""}`;

        if (label.includes("ปวช")) return 1;
        if (label.includes("ปวส")) return 2;
        if (label.includes("ป.ตรี")) return 3;

        return 99;
    };

    const getYearLevel = (group) => {
        const yearLevel = Number(group.year_level);

        if (yearLevel > 0) {
            return yearLevel;
        }

        const label = group.short_name_th || group.name_th || "";

        const match = label.match(/ปว(?:ช|ส)\.?(\d+)/);

        if (match?.[1]) {
            return Number(match[1]);
        }

        return 99;
    };

    const sortedGroups = useMemo(() => {
        return [...studentGroups].sort((a, b) => {
            const levelA = getEducationLevelOrder(a);
            const levelB = getEducationLevelOrder(b);

            if (levelA !== levelB) {
                return levelA - levelB;
            }

            const programA =
                a.program?.name_th ||
                a.program?.short_name_th ||
                "";

            const programB =
                b.program?.name_th ||
                b.program?.short_name_th ||
                "";

            if (programA !== programB) {
                return programA.localeCompare(programB, "th");
            }

            const yearA = getYearLevel(a);
            const yearB = getYearLevel(b);

            if (yearA !== yearB) {
                return yearA - yearB;
            }

            const roomA = Number(a.room || 0);
            const roomB = Number(b.room || 0);

            if (roomA !== roomB) {
                return roomA - roomB;
            }

            return String(a.short_name_th || "").localeCompare(
                String(b.short_name_th || ""),
                "th"
            );
        });
    }, [studentGroups]);

    const selectedGroups = useMemo(() => {
        return sortedGroups.filter((group) =>
            selectedIds.includes(Number(group.id))
        );
    }, [sortedGroups, selectedIds]);

    const filteredGroups = useMemo(() => {
        return sortedGroups.filter((group) => {
            const keyword = search.trim().toLowerCase();

            const label = `${group.short_name_th || ""} ${group.name_th || ""} ${
                group.group_code || ""
            } ${group.program?.name_th || ""} ${
                group.department?.name_th || ""
            }`.toLowerCase();

            if (keyword && !label.includes(keyword)) {
                return false;
            }

            if (filterMode === "own") {
                return (
                    teacherDepartmentId &&
                    Number(group.department_id) === Number(teacherDepartmentId)
                );
            }

            if (filterMode === "other") {
                return (
                    teacherDepartmentId &&
                    Number(group.department_id) !== Number(teacherDepartmentId)
                );
            }

            return true;
        });
    }, [sortedGroups, search, filterMode, teacherDepartmentId]);

    const groupedGroups = useMemo(() => {
        return filteredGroups.reduce((carry, group) => {
            const levelData =
                group.educationLevel ||
                group.education_level ||
                group.educationlevel ||
                {};

            let level =
                levelData.short_name_th ||
                levelData.name_th ||
                "";

            if (!level) {
                const label = group.short_name_th || group.name_th || "";

                if (label.includes("ปวช")) level = "ปวช.";
                else if (label.includes("ปวส")) level = "ปวส.";
                else if (label.includes("ป.ตรี")) level = "ป.ตรี";
                else level = "ไม่ระบุระดับ";
            }

            if (!carry[level]) carry[level] = [];

            carry[level].push(group);

            return carry;
        }, {});
    }, [filteredGroups]);

    const toggleGroup = (groupId) => {
        const id = Number(groupId);

        if (selectedIds.includes(id)) {
            onChange(selectedIds.filter((item) => item !== id));
            return;
        }

        onChange([...selectedIds, id]);
    };

    const removeGroup = (groupId) => {
        const id = Number(groupId);

        const nextIds = selectedIds.filter((item) => item !== id);

        const orderedIds = sortedGroups
            .filter((group) => nextIds.includes(Number(group.id)))
            .map((group) => Number(group.id));

        onChange(orderedIds);
    };

    const clearAll = () => onChange([]);

    const groupLabel = (group) => group.short_name_th || group.name_th || "-";

    const groupSubLabel = (group) =>
        group.program?.name_th ||
        group.program?.short_name_th ||
        group.department?.name_th ||
        "ไม่ระบุสาขา";

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                    <h3 className="text-base font-black text-slate-800">
                        กลุ่มเรียนที่ใช้กับตารางสอนนี้
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                        เลือกได้หลายกลุ่ม เหมาะสำหรับรายวิชาที่สอนรวมหลายห้อง
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                        <IconLayers size={14} />
                        เลือกแล้ว {selectedIds.length} กลุ่ม
                    </span>

                    {selectedIds.length > 0 && (
                        <button
                            type="button"
                            onClick={clearAll}
                            className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                        >
                            <IconTrash size={14} />
                            ล้างทั้งหมด
                        </button>
                    )}
                </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-[1.2fr_.9fr]">
                <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-3 flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                        <IconSearch size={18} className="text-slate-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="ค้นหากลุ่มเรียน..."
                            className="w-full bg-transparent text-sm font-semibold text-slate-700 outline-none placeholder:text-slate-400"
                        />
                    </div>

                    <div className="mb-4 flex flex-wrap gap-2">
                        <FilterButton
                            active={filterMode === "all"}
                            onClick={() => setFilterMode("all")}
                        >
                            ทั้งหมด
                        </FilterButton>

                        <FilterButton
                            active={filterMode === "own"}
                            onClick={() => setFilterMode("own")}
                        >
                            แผนกเดียวกับครู
                        </FilterButton>

                        <FilterButton
                            active={filterMode === "other"}
                            onClick={() => setFilterMode("other")}
                        >
                            แผนกอื่น
                        </FilterButton>
                    </div>

                    <div className="max-h-[390px] overflow-y-auto pr-1">
                        {filteredGroups.length > 0 ? (
                            <div className="space-y-4">
                                {Object.entries(groupedGroups).map(
                                    ([levelName, groups]) => (
                                        <div key={levelName}>
                                            <div className="mb-2 flex items-center gap-2">
                                                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700">
                                                    {levelName}
                                                </span>
                                                <span className="text-xs font-semibold text-slate-400">
                                                    {groups.length} กลุ่ม
                                                </span>
                                            </div>

                                            <div className="grid gap-3 md:grid-cols-2">
                                                {groups.map((group) => {
                                                    const isSelected =
                                                        selectedIds.includes(
                                                            Number(group.id)
                                                        );

                                                    return (
                                                        <button
                                                            key={group.id}
                                                            type="button"
                                                            onClick={() =>
                                                                toggleGroup(
                                                                    group.id
                                                                )
                                                            }
                                                            className={`rounded-2xl border p-3 text-left transition ${
                                                                isSelected
                                                                    ? "border-blue-500 bg-blue-50 shadow-sm"
                                                                    : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/40"
                                                            }`}
                                                        >
                                                            <div className="flex items-start gap-3">
                                                                <div
                                                                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                                                        isSelected
                                                                            ? "border-blue-600 bg-blue-600 text-white"
                                                                            : "border-slate-300 bg-white"
                                                                    }`}
                                                                >
                                                                    {isSelected && (
                                                                        <IconCheck size={14} />
                                                                    )}
                                                                </div>

                                                                <div className="min-w-0 flex-1">
                                                                    <div className="truncate text-sm font-black text-slate-800">
                                                                        {groupLabel(
                                                                            group
                                                                        )}
                                                                    </div>
                                                                    <div className="mt-1 line-clamp-2 text-xs font-medium text-slate-500">
                                                                        {groupSubLabel(
                                                                            group
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )
                                )}
                            </div>
                        ) : (
                            <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm font-semibold text-slate-400">
                                ไม่พบกลุ่มเรียน
                            </div>
                        )}
                    </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
                        <div>
                            <h4 className="text-sm font-black text-slate-800">
                                รายการที่เลือกแล้ว
                            </h4>
                            <p className="mt-0.5 text-xs text-slate-500">
                                จัดเรียงตามระดับ สาขา ชั้นปี และห้อง
                            </p>
                        </div>

                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-black text-slate-600">
                            {selectedGroups.length}
                        </span>
                    </div>

                    <div className="max-h-[390px] overflow-y-auto">
                        {selectedGroups.length > 0 ? (
                            selectedGroups.map((group, index) => (
                                <div
                                    key={group.id}
                                    className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 last:border-b-0"
                                >
                                    <div className="min-w-0">
                                        <div className="text-sm font-black text-slate-800">
                                            {index + 1}. {groupLabel(group)}
                                        </div>
                                        <div className="mt-1 text-xs font-medium text-slate-500">
                                            {groupSubLabel(group)}
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => removeGroup(group.id)}
                                        className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                                    >
                                        <IconX size={14} />
                                        ลบ
                                    </button>
                                </div>
                            ))
                        ) : (
                            <div className="p-8 text-center text-sm font-semibold text-slate-400">
                                ยังไม่ได้เลือกกลุ่มเรียน
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {error && (
                <p className="text-xs font-semibold text-red-500">{error}</p>
            )}
        </div>
    );
}

function FilterButton({ active, onClick, children }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
        >
            {children}
        </button>
    );
}