import { useMemo } from "react";

function getDepartmentKey(group) {
    return group.department?.id || group.department_id || "";
}

function getDepartmentName(group) {
    return (
        group.department?.name_th ||
        group.department?.short_name_th ||
        "ไม่ระบุแผนกวิชา"
    );
}

function getGroupLabel(group) {
    const code = group.group_code ? `${group.group_code} | ` : "";

    return `${code}${
        group.short_name_th ||
        group.name_th ||
        "ไม่ระบุชื่อกลุ่ม"
    }`;
}

function getLevelOrder(group) {
    const levelName =
        group.education_level?.short_name_th ||
        group.educationLevel?.short_name_th ||
        group.education_level?.name_th ||
        group.educationLevel?.name_th ||
        "";

    if (String(levelName).includes("ปวช")) return 1;
    if (String(levelName).includes("ปวส")) return 2;

    return 99;
}
function getGroupShortName(group) {
    return (
        group.short_name_th ||
        group.name_th ||
        ""
    );
}

function getClassYearOrder(group) {
    const text = getGroupShortName(group);

    // รองรับ ปวช.1/1, ปวส.2/1, ปวช 3/1
    const match = text.match(/ปว[ชส]\.?\s*(\d+)/);

    if (match) {
        return Number(match[1]);
    }

    return 99;
}

function getRoomOrder(group) {
    const text = getGroupShortName(group);

    // รองรับ ปวช.1/1, ปวส.2/2
    const match = text.match(/ปว[ชส]\.?\s*\d+\s*\/\s*(\d+)/);

    if (match) {
        return Number(match[1]);
    }

    return Number(group.room || 99);
}

function getGroupCodeOrder(group) {
    // ใช้ fallback กรณีอ่านชื่อกลุ่มไม่ได้
    // 692191001 ควรมาก่อน 682191001
    return Number(group.group_code || 0);
}

export default function StudentSearch({
    search,
    setSearch,
    departmentId,
    setDepartmentId,
    studentGroupId,
    setStudentGroupId,
    status,
    setStatus,
    groups,
    onSubmit,
    onClear,
}) {
    const departments = useMemo(() => {
        const map = new Map();

        groups.forEach((group) => {
            const key = String(getDepartmentKey(group));

            if (!key) return;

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
        return groups
            .filter((group) => {
                if (!departmentId) return true;

                return String(getDepartmentKey(group)) === String(departmentId);
            })
            .sort((a, b) => {
                const levelCompare = getLevelOrder(a) - getLevelOrder(b);
                if (levelCompare !== 0) return levelCompare;

                const yearCompare = getClassYearOrder(a) - getClassYearOrder(b);
                if (yearCompare !== 0) return yearCompare;

                const roomCompare = getRoomOrder(a) - getRoomOrder(b);
                if (roomCompare !== 0) return roomCompare;

                return getGroupCodeOrder(b) - getGroupCodeOrder(a);
            });
    }, [groups, departmentId]);

    const handleDepartmentChange = (value) => {
        setDepartmentId(value);
        setStudentGroupId("");
    };

    return (
        <form onSubmit={onSubmit} className="mb-5 space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                <select
                    value={departmentId}
                    onChange={(e) => handleDepartmentChange(e.target.value)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
                >
                    <option value="">ทุกแผนกวิชา</option>
                    {departments.map((department) => (
                        <option key={department.id} value={department.id}>
                            {department.name}
                        </option>
                    ))}
                </select>

                <select
                    value={studentGroupId}
                    onChange={(e) => setStudentGroupId(e.target.value)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
                >
                    <option value="">ทุกกลุ่มเรียน</option>
                    {filteredGroups.map((group) => (
                        <option key={group.id} value={group.id}>
                            {getGroupLabel(group)}
                        </option>
                    ))}
                </select>

                <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
                >
                    <option value="">ทุกสถานะ</option>
                    <option value="studying">กำลังเรียน</option>
                    <option value="graduated">สำเร็จการศึกษา</option>
                    <option value="resigned">ลาออก</option>
                    <option value="inactive">ปิดใช้งาน</option>
                </select>

                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ค้นหารหัส / ชื่อ / สกุล"
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
                />
            </div>

            <div className="flex justify-end gap-2">
                <button
                    type="button"
                    onClick={onClear}
                    className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                >
                    ล้างค่า
                </button>

                <button
                    type="submit"
                    className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
                >
                    ค้นหา
                </button>
            </div>
        </form>
    );
}