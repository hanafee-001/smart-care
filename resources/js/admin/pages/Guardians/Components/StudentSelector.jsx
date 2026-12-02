import { useMemo, useState } from "react";
import { Plus, Trash2, RotateCcw, Users } from "lucide-react";
import SelectField from "./SelectField";

const relationships = [
    "บิดา",
    "มารดา",
    "ปู่",
    "ย่า",
    "ตา",
    "ยาย",
    "ลุง",
    "ป้า",
    "น้า",
    "อา",
    "พี่",
    "ญาติ",
    "ผู้ดูแล",
    "อื่น ๆ",
];

const pendingDefaults = {
    student_id: "",
    relationship: "",
    is_primary: false,
    can_receive_notification: true,
};

export default function StudentSelector({
    students = [],
    value = [],
    onChange,
    errors,
}) {
    const [programId, setProgramId] = useState("");
    const [studentGroupId, setStudentGroupId] = useState("");
    const [search, setSearch] = useState("");
    const [pending, setPending] = useState(pendingDefaults);

    const getGroup = (student) => {
        return student.student_group || student.studentGroup;
    };

    const getLevel = (group) => {
        return group?.education_level || group?.educationLevel;
    };

    const getProgramKey = (group) => {
        const program = group?.program;
        const level = getLevel(group);

        return `${level?.id || "no-level"}-${program?.id || "no-program"}`;
    };

    const getProgramLabel = (program) => {
        if (!program) return "-";

        return program.education_level_name
            ? `${program.education_level_name} - ${program.name_th}`
            : program.name_th;
    };

    const getStudentLabel = (student) => {
        if (!student) return "ไม่พบข้อมูลนักเรียน";

        const group = getGroup(student);

        return `${student.student_code || "-"} - ${student.full_name || ""}${
            group ? ` (${group.short_name_th || group.name_th})` : ""
        }`;
    };

    const getStudentDescription = (student) => {
        if (!student) return "";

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

    const studentsById = useMemo(() => {
        const map = new Map();

        students.forEach((student) => {
            map.set(String(student.id), student);
        });

        return map;
    }, [students]);

    const programs = useMemo(() => {
        const map = new Map();

        students.forEach((student) => {
            const group = getGroup(student);
            const program = group?.program;
            const level = getLevel(group);

            if (!program) return;

            const key = getProgramKey(group);

            map.set(key, {
                key,
                id: program.id,
                name_th: program.name_th,
                short_name_th: program.short_name_th,
                education_level_name:
                    level?.short_name_th || level?.name_th || "",
            });
        });

        return [...map.values()].sort((a, b) =>
            getProgramLabel(a).localeCompare(getProgramLabel(b), "th")
        );
    }, [students]);

    const studentGroups = useMemo(() => {
        const map = new Map();

        students.forEach((student) => {
            const group = getGroup(student);

            if (!group) return;

            if (programId && getProgramKey(group) !== programId) {
                return;
            }

            map.set(String(group.id), group);
        });

        return [...map.values()].sort((a, b) =>
            String(a.short_name_th || a.name_th || "").localeCompare(
                String(b.short_name_th || b.name_th || ""),
                "th"
            )
        );
    }, [students, programId]);

    const selectedStudentIds = value
        .map((item) => Number(item.student_id))
        .filter(Boolean);

    const filteredStudents = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        if (!programId && !studentGroupId && !keyword) {
            return [];
        }

        return students
            .filter((student) => {
                const group = getGroup(student);

                if (selectedStudentIds.includes(Number(student.id))) {
                    return false;
                }

                if (programId && getProgramKey(group) !== programId) {
                    return false;
                }

                if (
                    studentGroupId &&
                    String(group?.id) !== String(studentGroupId)
                ) {
                    return false;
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
            .sort((a, b) =>
                String(a.student_code || "").localeCompare(
                    String(b.student_code || ""),
                    "th"
                )
            );
    }, [students, programId, studentGroupId, search, selectedStudentIds]);

    const hasSearchFilter = programId || studentGroupId || search;

    const selectedPendingStudent = pending.student_id
        ? studentsById.get(String(pending.student_id))
        : null;

    function updatePending(field, fieldValue) {
        setPending((current) => ({
            ...current,
            [field]: fieldValue,
        }));
    }

    function resetSearchPanel() {
        setProgramId("");
        setStudentGroupId("");
        setSearch("");
        setPending((current) => ({
            ...current,
            student_id: "",
        }));
    }

    function addStudent() {
        if (!pending.student_id) return;

        onChange([
            ...value,
            {
                student_id: pending.student_id,
                relationship: pending.relationship,
                is_primary: pending.is_primary,
                can_receive_notification: pending.can_receive_notification,
            },
        ]);

        setPending({
            ...pendingDefaults,
            relationship: pending.relationship,
            can_receive_notification: true,
        });
    }

    function removeStudent(index) {
        onChange(value.filter((_, i) => i !== index));
    }

    function updateItem(index, field, fieldValue) {
        const newValue = [...value];

        newValue[index] = {
            ...newValue[index],
            [field]: fieldValue,
        };

        onChange(newValue);
    }

    return (
        <section className="rounded-3xl border border-teal-200 bg-gradient-to-br from-teal-50 via-emerald-50 to-white p-5 shadow-sm">
            <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-100 via-emerald-100 to-cyan-100 text-teal-600 shadow-sm ring-1 ring-teal-200">
                        <Users size={20} />
                    </div>

                    <div>
                        <h3 className="text-base font-bold text-slate-800">
                            นักเรียนในปกครอง
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                            ค้นหาและเพิ่มนักเรียนที่อยู่ในการดูแลของผู้ปกครอง
                        </p>
                    </div>
                </div>
        

                <div className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    เลือกแล้ว {value.length} คน
                </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                    <div>
                        <h4 className="text-sm font-bold text-slate-700">
                            ค้นหาและเพิ่มนักเรียน
                        </h4>
                        <p className="mt-1 text-xs text-slate-500">
                            เลือกสาขา/กลุ่มเรียนเพื่อลดรายชื่อ หรือพิมพ์รหัส ชื่อ นามสกุล เพื่อค้นหาโดยตรง
                        </p>
                    </div>

                    {hasSearchFilter && (
                        <button
                            type="button"
                            onClick={resetSearchPanel}
                            className="inline-flex w-fit items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                        >
                            <RotateCcw size={12} />
                            ล้างตัวกรอง
                        </button>
                    )}
                </div>

                <div className="grid gap-3 lg:grid-cols-3">
                    <SelectField
                        label="สาขาวิชา"
                        value={programId}
                        onChange={(e) => {
                            setProgramId(e.target.value);
                            setStudentGroupId("");
                            setPending((current) => ({
                                ...current,
                                student_id: "",
                            }));
                        }}
                    >
                        <option value="">ทั้งหมด</option>

                        {programs.map((program) => (
                            <option key={program.key} value={program.key}>
                                {getProgramLabel(program)}
                            </option>
                        ))}
                    </SelectField>

                    <SelectField
                        label="กลุ่มเรียน"
                        value={studentGroupId}
                        onChange={(e) => {
                            setStudentGroupId(e.target.value);
                            setPending((current) => ({
                                ...current,
                                student_id: "",
                            }));
                        }}
                    >
                        <option value="">ทั้งหมด</option>

                        {studentGroups.map((group) => (
                            <option key={group.id} value={group.id}>
                                {group.short_name_th || group.name_th}
                            </option>
                        ))}
                    </SelectField>

                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">
                            ค้นหา
                        </label>

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPending((current) => ({
                                    ...current,
                                    student_id: "",
                                }));
                            }}
                            placeholder="รหัส / ชื่อ / นามสกุล"
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                        />
                    </div>
                </div>

                <div className="mt-3 grid gap-3 lg:grid-cols-[1.6fr_1fr_auto] lg:items-end">
                    <SelectField
                        label="นักเรียน"
                        value={pending.student_id}
                        onChange={(e) =>
                            updatePending("student_id", e.target.value)
                        }
                        required
                    >
                        <option value="">
                            {hasSearchFilter
                                ? "-- เลือกนักเรียน --"
                                : "-- เลือกสาขา/กลุ่มเรียน หรือพิมพ์ค้นหาก่อน --"}
                        </option>

                        {filteredStudents.map((student) => (
                            <option key={student.id} value={student.id}>
                                {getStudentLabel(student)}
                            </option>
                        ))}
                    </SelectField>

                    <SelectField
                        label="ความสัมพันธ์"
                        value={pending.relationship}
                        onChange={(e) =>
                            updatePending("relationship", e.target.value)
                        }
                    >
                        <option value="">-- เลือกความสัมพันธ์ --</option>

                        {relationships.map((relationship) => (
                            <option key={relationship} value={relationship}>
                                {relationship}
                            </option>
                        ))}
                    </SelectField>

                    <button
                        type="button"
                        onClick={addStudent}
                        disabled={!pending.student_id}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                        <Plus size={16} />
                        เพิ่มเข้ารายการ
                    </button>
                </div>

                <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-col gap-2 md:flex-row md:gap-4">
                        <label className="inline-flex items-center gap-2 text-sm text-slate-600">
                            <input
                                type="checkbox"
                                checked={!!pending.is_primary}
                                onChange={(e) =>
                                    updatePending(
                                        "is_primary",
                                        e.target.checked
                                    )
                                }
                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                            ผู้ปกครองหลัก
                        </label>

                        <label className="inline-flex items-center gap-2 text-sm text-slate-600">
                            <input
                                type="checkbox"
                                checked={!!pending.can_receive_notification}
                                onChange={(e) =>
                                    updatePending(
                                        "can_receive_notification",
                                        e.target.checked
                                    )
                                }
                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                            รับการแจ้งเตือน
                        </label>
                    </div>

                    {selectedPendingStudent && (
                        <div className="w-fit rounded-full bg-white px-3 py-1 text-xs text-slate-500 ring-1 ring-slate-200">
                            {getStudentDescription(selectedPendingStudent)}
                        </div>
                    )}
                </div>

                {hasSearchFilter && filteredStudents.length === 0 && (
                    <div className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
                        ไม่พบนักเรียนตามเงื่อนไขที่ค้นหา
                    </div>
                )}
            </div>

            <div className="mt-5">
                <div className="mb-3 flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
                    <div>
                        <h4 className="text-sm font-bold text-slate-700">
                            รายชื่อนักเรียนที่เลือกแล้ว
                        </h4>
                        <p className="mt-1 text-xs text-slate-500">
                            สามารถแก้ไขความสัมพันธ์ สิทธิ์แจ้งเตือน หรือลบออกจากรายการได้
                        </p>
                    </div>
                </div>

                {value.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                        ยังไม่ได้เลือกนักเรียน
                    </div>
                )}

                {value.length > 0 && (
                    <div className="overflow-hidden rounded-2xl border border-slate-200">
                        <div className="hidden grid-cols-[1.6fr_0.8fr_0.6fr_0.7fr_auto] gap-3 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-500 md:grid">
                            <div>นักเรียน</div>
                            <div>ความสัมพันธ์</div>
                            <div>ผู้ปกครองหลัก</div>
                            <div>แจ้งเตือน</div>
                            <div className="text-right">จัดการ</div>
                        </div>

                        <div className="divide-y divide-slate-100">
                            {value.map((item, index) => {
                                const student = studentsById.get(
                                    String(item.student_id)
                                );

                                return (
                                    <div
                                        key={`${item.student_id}-${index}`}
                                        className="grid gap-3 bg-white px-4 py-3 md:grid-cols-[1.6fr_0.8fr_0.6fr_0.7fr_auto] md:items-center"
                                    >
                                        <div className="min-w-0">
                                            <div className="text-sm font-bold text-slate-800">
                                                {getStudentLabel(student)}
                                            </div>

                                            <div className="mt-0.5 text-xs text-slate-500">
                                                {getStudentDescription(student)}
                                            </div>

                                            {errors?.[
                                                `students.${index}.student_id`
                                            ] && (
                                                <p className="mt-1 text-xs text-red-500">
                                                    {
                                                        errors[
                                                            `students.${index}.student_id`
                                                        ]
                                                    }
                                                </p>
                                            )}
                                        </div>

                                        <SelectField
                                            label=""
                                            value={item.relationship}
                                            onChange={(e) =>
                                                updateItem(
                                                    index,
                                                    "relationship",
                                                    e.target.value
                                                )
                                            }
                                            error={
                                                errors?.[
                                                    `students.${index}.relationship`
                                                ]
                                            }
                                        >
                                            <option value="">
                                                -- เลือก --
                                            </option>

                                            {relationships.map(
                                                (relationship) => (
                                                    <option
                                                        key={relationship}
                                                        value={relationship}
                                                    >
                                                        {relationship}
                                                    </option>
                                                )
                                            )}
                                        </SelectField>

                                        <label className="inline-flex items-center gap-2 text-sm text-slate-600">
                                            <input
                                                type="checkbox"
                                                checked={!!item.is_primary}
                                                onChange={(e) =>
                                                    updateItem(
                                                        index,
                                                        "is_primary",
                                                        e.target.checked
                                                    )
                                                }
                                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />

                                            <span className="md:hidden">
                                                ผู้ปกครองหลัก
                                            </span>
                                        </label>

                                        <label className="inline-flex items-center gap-2 text-sm text-slate-600">
                                            <input
                                                type="checkbox"
                                                checked={
                                                    !!item.can_receive_notification
                                                }
                                                onChange={(e) =>
                                                    updateItem(
                                                        index,
                                                        "can_receive_notification",
                                                        e.target.checked
                                                    )
                                                }
                                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />

                                            <span className="md:hidden">
                                                รับแจ้งเตือน
                                            </span>
                                        </label>

                                        <div className="flex justify-end">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeStudent(index)
                                                }
                                                className="inline-flex items-center justify-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                                            >
                                                <Trash2 size={14} />
                                                ลบ
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {errors?.students && (
                <p className="mt-2 text-xs text-red-500">{errors.students}</p>
            )}
        </section>
    );
}