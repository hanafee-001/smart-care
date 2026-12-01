import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, Search } from "lucide-react";
import AdminFormModal from "../../../Components/AdminFormModal";

function normalizeText(value) {
    return String(value || "").trim().toLowerCase();
}

function getDepartmentKey(group) {
    return group.department?.id || "none";
}

function getDepartmentName(group) {
    return (
        group.department?.name_th ||
        group.department?.short_name_th ||
        "ไม่ระบุแผนกวิชา"
    );
}

function getEducationLevelName(group) {
    return (
        group.education_level?.short_name_th ||
        group.educationLevel?.short_name_th ||
        group.education_level?.name_th ||
        group.educationLevel?.name_th ||
        "ไม่ระบุระดับ"
    );
}

function getLevelOrder(levelName) {
    const value = String(levelName || "");

    if (value.includes("ปวช")) return 1;
    if (value.includes("ปวส")) return 2;

    return 99;
}

function getProgramKey(group) {
    const levelId =
        group.education_level?.id ||
        group.educationLevel?.id ||
        group.education_level_id ||
        "none";

    const programId =
        group.program?.id ||
        group.program_id ||
        "none";

    return `${levelId}-${programId}`;
}

function getProgramName(group) {
    return (
        group.program?.name_th ||
        group.program?.short_name_th ||
        "ไม่ระบุสาขาวิชา"
    );
}

// function getGroupLabel(group) {
//     const code = group.group_code ? `${group.group_code} | ` : "";
//     return `${code}${group.name_th || group.short_name_th || "ไม่ระบุชื่อกลุ่ม"}`;
// }
function getGroupLabel(group) {
    const code = group.group_code ? `${group.group_code} | ` : "";

    return `${code}${
        group.short_name_th ||
        group.name_th ||
        "ไม่ระบุชื่อกลุ่ม"
    }`;
}

function groupSearchText(group) {
    return [
        group.group_code,
        group.name_th,
        group.short_name_th,
        group.department?.name_th,
        group.department?.short_name_th,
        group.program?.name_th,
        group.program?.short_name_th,
        group.education_level?.name_th,
        group.education_level?.short_name_th,
        group.educationLevel?.name_th,
        group.educationLevel?.short_name_th,
    ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
}

export default function StudentTemplateModal({
    show,
    onClose,
    groups = [],
}) {
    const [departmentId, setDepartmentId] = useState("");
    const [groupSearch, setGroupSearch] = useState("");
    const [selectedGroupIds, setSelectedGroupIds] = useState([]);
    const [downloading, setDownloading] = useState(false);
    const [errors, setErrors] = useState([]);

    const departments = useMemo(() => {
        const map = new Map();

        groups.forEach((group) => {
            const key = String(getDepartmentKey(group));

            if (!map.has(key)) {
                map.set(key, {
                    id: key,
                    name: getDepartmentName(group),
                });
            }
        });

        return Array.from(map.values()).sort((a, b) =>
            a.name.localeCompare(b.name, "th")
        );
    }, [groups]);

    const filteredGroups = useMemo(() => {
        const keyword = normalizeText(groupSearch);

        return groups.filter((group) => {
            const sameDepartment = departmentId
                ? String(getDepartmentKey(group)) === String(departmentId)
                : true;

            if (!sameDepartment) return false;

            if (!keyword) return true;

            return groupSearchText(group).includes(keyword);
        });
    }, [groups, departmentId, groupSearch]);

    const groupedByProgram = useMemo(() => {
        const map = new Map();

        filteredGroups.forEach((group) => {
            const key = String(getProgramKey(group));

            if (!map.has(key)) {
                map.set(key, {
                    id: key,
                    levelName: getEducationLevelName(group),
                    programName: getProgramName(group),
                    groups: [],
                });
            }

            map.get(key).groups.push(group);
        });

        return Array.from(map.values()).sort((a, b) => {
            const levelCompare =
                getLevelOrder(a.levelName) - getLevelOrder(b.levelName);

            if (levelCompare !== 0) return levelCompare;

            return a.programName.localeCompare(b.programName, "th");
        });
    }, [filteredGroups]);

    const selectedGroupIdSet = useMemo(() => {
        return new Set(selectedGroupIds.map((id) => Number(id)));
    }, [selectedGroupIds]);

    const toggleGroup = (groupId) => {
        const normalizedId = Number(groupId);
        setErrors([]);

        setSelectedGroupIds((current) => {
            if (current.includes(normalizedId)) {
                return current.filter((id) => id !== normalizedId);
            }

            if (current.length >= 30) {
                setErrors(["เลือกกลุ่มได้สูงสุด 30 กลุ่มต่อไฟล์ Template"]);
                return current;
            }

            return [...current, normalizedId];
        });
    };

    const selectFilteredGroups = () => {
        const nextIds = filteredGroups
            .slice(0, 30)
            .map((group) => Number(group.id));

        setSelectedGroupIds(nextIds);
        setErrors([]);
    };

    const clearSelectedGroups = () => {
        setSelectedGroupIds([]);
        setErrors([]);
    };

    const selectProgramGroups = (programGroups) => {
        setErrors([]);

        setSelectedGroupIds((current) => {
            const currentSet = new Set(current.map((id) => Number(id)));

            for (const group of programGroups) {
                if (currentSet.size >= 30) break;
                currentSet.add(Number(group.id));
            }

            return Array.from(currentSet);
        });
    };

    const clearProgramGroups = (programGroups) => {
        const programIds = new Set(
            programGroups.map((group) => Number(group.id))
        );

        setSelectedGroupIds((current) =>
            current.filter((id) => !programIds.has(Number(id)))
        );
        setErrors([]);
    };

    const downloadTemplate = async () => {
        if (selectedGroupIds.length === 0) {
            setErrors([
                "กรุณาเลือกกลุ่มผู้เรียนอย่างน้อย 1 กลุ่มก่อนดาวน์โหลด Template",
            ]);
            return;
        }

        setDownloading(true);
        setErrors([]);

        try {
            const params = new URLSearchParams();

            selectedGroupIds.forEach((id) => {
                params.append("group_ids[]", id);
            });

            window.location.href = `${route("admin.students.import.template")}?${params.toString()}`;
        } finally {
            setDownloading(false);
        }
    };

    const closeModal = () => {
        if (downloading) return;

        setDepartmentId("");
        setGroupSearch("");
        setSelectedGroupIds([]);
        setErrors([]);
        onClose();
    };

    const footer = (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-slate-500">
                เลือกแล้ว {selectedGroupIds.length} / 30 กลุ่ม
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                <button
                    type="button"
                    onClick={closeModal}
                    disabled={downloading}
                    className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    ปิด
                </button>
                <button
                    type="button"
                    onClick={downloadTemplate}
                    disabled={downloading || selectedGroupIds.length === 0}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <FileSpreadsheet size={18} />
                    {downloading ? "กำลังสร้าง Template..." : "ดาวน์โหลด Template Excel"}
                </button>
            </div>
        </div>
    );

    return (
        <AdminFormModal
            isOpen={show}
            title="ดาวน์โหลด Template นำเข้านักเรียน"
            subtitle="เลือกกลุ่มผู้เรียนที่ต้องการ ระบบจะสร้างไฟล์ Excel"
            onClose={closeModal}
            footer={footer}
            maxWidth="max-w-5xl"
        >
            <div className="space-y-3">
                <div className="rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-800">
                    <div className="font-semibold">คำแนะนำ</div>
                    <div className="mt-1 leading-6">
                        เลือกกลุ่มผู้เรียนที่ต้องการ ระบบจะสร้างไฟล์ Excel หลาย Sheet ตามจำนวนกลุ่มที่เลือก
                        โดยใช้ <span className="font-semibold">group_code</span> เป็นชื่อ Sheet
                    </div>
                    <div className="mt-1 text-xs text-sky-700">
                        แนะนำไม่เกิน 20 กลุ่มต่อไฟล์ และระบบจำกัดสูงสุด 30 กลุ่มต่อไฟล์
                    </div>
                </div>

                {errors.length > 0 && (
                    <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                        <div className="font-semibold">พบข้อผิดพลาด</div>
                        <ul className="mt-2 list-disc space-y-1 pl-5">
                            {errors.map((message, index) => (
                                <li key={`${message}-${index}`}>{message}</li>
                            ))}
                        </ul>
                    </div>
                )}

                <div className="grid gap-3 md:grid-cols-[260px_minmax(0,1fr)]">
                    <div>
                        <label className="mb-1 block text-sm font-semibold text-slate-700">
                            แผนกวิชา
                        </label>
                        <select
                            value={departmentId}
                            onChange={(e) => {
                                setDepartmentId(e.target.value);
                                setGroupSearch("");
                            }}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                        >
                            <option value="">ทุกแผนกวิชา</option>
                            {departments.map((department) => (
                                <option key={department.id} value={department.id}>
                                    {department.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-semibold text-slate-700">
                            ค้นหากลุ่มผู้เรียน
                        </label>
                        <div className="relative">
                            <Search
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                size={18}
                            />
                            <input
                                value={groupSearch}
                                onChange={(e) => setGroupSearch(e.target.value)}
                                placeholder="ค้นหา group_code / กลุ่ม / สาขาวิชา"
                                className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-3 text-sm outline-none focus:border-indigo-500"
                            />
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                        type="button"
                        onClick={selectFilteredGroups}
                        className="rounded-full bg-indigo-50 px-3 py-1 font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                        เลือกตามรายการที่ค้นหา
                    </button>
                    <button
                        type="button"
                        onClick={clearSelectedGroups}
                        className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-600 hover:bg-slate-200"
                    >
                        ล้างที่เลือก
                    </button>
                    <span className="text-slate-500">
                        พบ {filteredGroups.length} กลุ่ม · เลือกแล้ว {selectedGroupIds.length} / 30 กลุ่ม
                    </span>
                </div>

                <div className="max-h-[50vh] overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-2.5">
                    {filteredGroups.length === 0 && (
                        <div className="rounded-xl bg-white p-6 text-center text-sm text-slate-500">
                            ไม่พบกลุ่มผู้เรียนตามเงื่อนไขที่เลือก
                        </div>
                    )}

                    <div className="space-y-3">
                        {groupedByProgram.map((program) => {
                            const programGroupIds = program.groups.map((group) =>
                                Number(group.id)
                            );
                            const selectedInProgram = programGroupIds.filter((id) =>
                                selectedGroupIdSet.has(id)
                            ).length;

                            return (
                                <section
                                    key={program.id}
                                    className="rounded-xl border border-slate-100 bg-white p-2.5"
                                >
                                    <div className="flex flex-col gap-2 border-b border-slate-100 pb-2 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                                                {program.levelName}
                                            </span>
                                            <h3 className="text-sm font-bold text-slate-800">
                                                {program.programName}
                                            </h3>
                                            <span className="text-xs text-slate-500">
                                                {program.groups.length} กลุ่ม · เลือกแล้ว {selectedInProgram} กลุ่ม
                                            </span>
                                        </div>

                                        <div className="flex gap-2 text-xs">
                                            <button
                                                type="button"
                                                onClick={() => selectProgramGroups(program.groups)}
                                                className="rounded-full bg-indigo-50 px-3 py-1 font-semibold text-indigo-700 hover:bg-indigo-100"
                                            >
                                                เลือกสาขานี้
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => clearProgramGroups(program.groups)}
                                                className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-600 hover:bg-slate-200"
                                            >
                                                ล้างสาขานี้
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mt-2 grid gap-2 md:grid-cols-2">
                                        {program.groups.map((group) => {
                                            const checked = selectedGroupIdSet.has(
                                                Number(group.id)
                                            );

                                            return (
                                                <label
                                                    key={group.id}
                                                    className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                                                        checked
                                                            ? "border-indigo-200 bg-indigo-50 text-indigo-900"
                                                            : "border-slate-100 bg-slate-50 text-slate-700 hover:border-slate-200"
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() => toggleGroup(group.id)}
                                                        className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                                    />
                                                    <span className="min-w-0">
                                                        <span className="block font-semibold">
                                                            {getGroupLabel(group)}
                                                        </span>
                                                        <span className="mt-0.5 block text-xs text-slate-500">
                                                            {getProgramName(group)}
                                                        </span>
                                                    </span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                </div>
            </div>
        </AdminFormModal>
    );
}