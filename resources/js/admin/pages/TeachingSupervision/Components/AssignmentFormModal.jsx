import { useEffect, useMemo, useState } from "react";
import {
    AlertTriangle,
    Check,
    Search,
    SlidersHorizontal,
    Trash2,
    UserRound,
    UsersRound,
} from "lucide-react";

import AdminFormModal from "@/admin/Components/AdminFormModal";

export default function AssignmentFormModal({
    isOpen,
    form,
    team,
    teachers = [],
    onClose,
    onSubmit,
}) {
    const formId = "teaching-supervision-assignment-form";
    const [keyword, setKeyword] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState("");
    const [positionFilter, setPositionFilter] = useState("");

    useEffect(() => {
        if (!isOpen) return;

        setKeyword("");
        setDepartmentFilter("");
        setPositionFilter("");
    }, [isOpen, team?.id]);

    const teacherMap = useMemo(
        () => new Map(teachers.map((teacher) => [String(teacher.id), teacher])),
        [teachers]
    );

    const selectedTeacherIds = Array.isArray(form.data.teacher_ids)
        ? form.data.teacher_ids.map(String)
        : [];

    const selectedTeacherIdSet = useMemo(
        () => new Set(selectedTeacherIds),
        [selectedTeacherIds]
    );

    const existingTeachers = useMemo(() => {
        if (!team) return [];

        return teachers
            .filter(
                (teacher) =>
                    teacher.assignment?.is_active &&
                    String(teacher.assignment.team_id) === String(team.id)
            )
            .sort(compareTeachers);
    }, [teachers, team]);


    const selectedTeachers = useMemo(() => {
        return selectedTeacherIds
            .map((teacherId) => teacherMap.get(String(teacherId)))
            .filter(Boolean)
            .sort(compareTeachers);
    }, [selectedTeacherIds, teacherMap]);

    const resultTeachers = useMemo(() => {
        return [
            ...existingTeachers.map((teacher) => ({
                teacher,
                source: "existing",
            })),
            ...selectedTeachers.map((teacher) => ({
                teacher,
                source: "new",
            })),
        ].sort((left, right) => compareTeachers(left.teacher, right.teacher));
    }, [existingTeachers, selectedTeachers]);

    const departmentOptions = useMemo(() => {
        const options = new Map();

        teachers.forEach((teacher) => {
            const key = String(teacher.department_id || "none");

            if (!options.has(key)) {
                options.set(key, {
                    value: key,
                    label: teacher.department_name || "ไม่ระบุแผนก",
                    sort: Number(teacher.department_sort ?? 9999),
                });
            }
        });

        return Array.from(options.values()).sort(
            (left, right) =>
                left.sort - right.sort ||
                left.label.localeCompare(right.label, "th")
        );
    }, [teachers]);

    const positionOptions = useMemo(() => {
        const options = new Map();

        teachers.forEach((teacher) => {
            const key = teacher.position_key || teacher.position_label;

            if (!key || options.has(key)) return;

            options.set(key, {
                value: key,
                label: teacher.position_label || "ไม่ระบุตำแหน่ง",
                sort: Number(teacher.position_sort ?? 9999),
            });
        });

        return Array.from(options.values()).sort(
            (left, right) =>
                left.sort - right.sort ||
                left.label.localeCompare(right.label, "th")
        );
    }, [teachers]);

    const filteredTeachers = useMemo(() => {
        const searchText = keyword.trim().toLocaleLowerCase("th-TH");

        return teachers.filter((teacher) => {
            const matchesKeyword =
                !searchText ||
                String(teacher.search_text || teacher.name || "")
                    .toLocaleLowerCase("th-TH")
                    .includes(searchText);

            const matchesDepartment =
                !departmentFilter ||
                String(teacher.department_id || "none") === departmentFilter;

            const matchesPosition =
                !positionFilter ||
                String(teacher.position_key || teacher.position_label) ===
                    positionFilter;

            return matchesKeyword && matchesDepartment && matchesPosition;
        });
    }, [teachers, keyword, departmentFilter, positionFilter]);

    const groupedTeachers = useMemo(() => {
        const groups = new Map();

        filteredTeachers.forEach((teacher) => {
            const key = String(teacher.department_id || "none");

            if (!groups.has(key)) {
                groups.set(key, {
                    key,
                    label: teacher.department_name || "ไม่ระบุแผนก",
                    sort: Number(teacher.department_sort ?? 9999),
                    teachers: [],
                });
            }

            groups.get(key).teachers.push(teacher);
        });

        return Array.from(groups.values())
            .map((group) => ({
                ...group,
                teachers: [...group.teachers].sort(compareTeachers),
            }))
            .sort(
                (left, right) =>
                    left.sort - right.sort ||
                    left.label.localeCompare(right.label, "th")
            );
    }, [filteredTeachers]);

    const evaluatorUserIds = useMemo(
        () =>
            new Set(
                (team?.evaluator_user_ids || []).map((userId) =>
                    String(userId)
                )
            ),
        [team]
    );

    const teacherState = (teacher) => {
        const activeAssignment = teacher.assignment?.is_active;
        const assignmentTeamId = teacher.assignment?.team_id;

        if (
            activeAssignment &&
            String(assignmentTeamId) === String(team?.id)
        ) {
            return {
                type: "existing",
                label: "อยู่ในชุดนี้แล้ว",
            };
        }

        if (activeAssignment) {
            return {
                type: "other-team",
                label: `อยู่${teacher.assignment?.team_name || "ในชุดอื่น"}`,
            };
        }

        if (
            teacher.user_id &&
            evaluatorUserIds.has(String(teacher.user_id))
        ) {
            return {
                type: "evaluator",
                label: "เป็นผู้ประเมินในชุดนี้",
            };
        }

        if (selectedTeacherIdSet.has(String(teacher.id))) {
            return {
                type: "selected",
                label: "เลือกใหม่",
            };
        }

        return {
            type: "available",
            label: "",
        };
    };

    const toggleTeacher = (teacher) => {
        const state = teacherState(teacher);

        if (!["available", "selected"].includes(state.type)) return;

        const teacherId = String(teacher.id);

        if (selectedTeacherIdSet.has(teacherId)) {
            form.setData(
                "teacher_ids",
                selectedTeacherIds.filter((id) => id !== teacherId)
            );
            form.clearErrors();
            return;
        }

        form.setData("teacher_ids", [...selectedTeacherIds, teacherId]);
        form.clearErrors();
    };

    const removeSelectedTeacher = (teacherId) => {
        const normalizedId = String(teacherId);

        form.setData(
            "teacher_ids",
            selectedTeacherIds.filter((id) => id !== normalizedId)
        );
        form.clearErrors();
    };

    const clearFilters = () => {
        setKeyword("");
        setDepartmentFilter("");
        setPositionFilter("");
    };

    const hasFilters = Boolean(
        keyword || departmentFilter || positionFilter
    );

    const validationMessages = Object.entries(form.errors || {})
        .filter(
            ([key]) =>
                key === "teacher_ids" ||
                key.startsWith("teacher_ids.") ||
                key === "team_id"
        )
        .map(([, message]) => message)
        .filter(Boolean);

    const totalAfterSave =
        existingTeachers.length + selectedTeachers.length;

    return (
        <AdminFormModal
            isOpen={isOpen}
            title="จัดสรรครูให้ชุดคณะกรรมการ"
            subtitle={team ? `ชุด: ${team.name}` : "เลือกชุดคณะกรรมการ"}
            onClose={onClose}
            maxWidth="max-w-7xl"
            footer={
                <div className="grid grid-cols-1 gap-2 sm:flex sm:items-center sm:justify-between">
                    <div className="text-sm text-slate-500">
                        ในชุดเดิม {existingTeachers.length} คน · เลือกเพิ่ม {selectedTeachers.length} คน · หลังบันทึก {totalAfterSave} คน
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:flex sm:justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={form.processing}
                            className="rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50 sm:py-2"
                        >
                            ยกเลิก
                        </button>

                        <button
                            type="submit"
                            form={formId}
                            disabled={
                                form.processing ||
                                !team ||
                                selectedTeachers.length === 0
                            }
                            className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:py-2"
                        >
                            {form.processing
                                ? "กำลังบันทึก..."
                                : `จัดสรรเพิ่ม ${selectedTeachers.length} คน`}
                        </button>
                    </div>
                </div>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="space-y-5">
                <SearchPanel
                    keyword={keyword}
                    departmentFilter={departmentFilter}
                    positionFilter={positionFilter}
                    departmentOptions={departmentOptions}
                    positionOptions={positionOptions}
                    resultCount={filteredTeachers.length}
                    hasFilters={hasFilters}
                    onKeywordChange={setKeyword}
                    onDepartmentChange={setDepartmentFilter}
                    onPositionChange={setPositionFilter}
                    onClearFilters={clearFilters}
                />

                <SelectedTeachersPanel
                    entries={resultTeachers}
                    existingCount={existingTeachers.length}
                    newCount={selectedTeachers.length}
                    onRemove={removeSelectedTeacher}
                />

                {validationMessages.length > 0 && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {validationMessages.map((message, index) => (
                            <div key={`${message}-${index}`}>{message}</div>
                        ))}
                    </div>
                )}

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70">
                    <div className="max-h-[48vh] space-y-4 overflow-y-auto p-3 md:p-4">
                        {groupedTeachers.length ? (
                            groupedTeachers.map((group) => (
                                <TeacherGroup
                                    key={group.key}
                                    group={group}
                                    teacherState={teacherState}
                                    onToggle={toggleTeacher}
                                />
                            ))
                        ) : (
                            <div className="rounded-2xl bg-white px-4 py-12 text-center">
                                <UserRound
                                    size={38}
                                    className="mx-auto text-slate-300"
                                />
                                <div className="mt-3 font-bold text-slate-700">
                                    ไม่พบครู
                                </div>
                                <div className="mt-1 text-sm text-slate-500">
                                    ลองเปลี่ยนคำค้นหา แผนก หรือตำแหน่ง
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700">
                    รายชื่อเดิมในชุดแสดงไว้เพื่อช่วยตรวจสอบ แต่แก้ไขจากหน้าต่างนี้ไม่ได้ ครูที่อยู่ชุดอื่นหรือเป็นผู้ประเมินในชุดนี้จะเลือกไม่ได้
                </div>
            </form>
        </AdminFormModal>
    );
}

function SearchPanel({
    keyword,
    departmentFilter,
    positionFilter,
    departmentOptions,
    positionOptions,
    resultCount,
    hasFilters,
    onKeywordChange,
    onDepartmentChange,
    onPositionChange,
    onClearFilters,
}) {
    return (
        <section className="rounded-2xl border border-blue-100 bg-slate-50 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h3 className="font-bold text-slate-800">
                        ค้นหาและเลือกครู
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                        แสดงรายชื่อเดิมของชุด และเลือกครูเพิ่มได้หลายคนในครั้งเดียว
                    </p>
                </div>

                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                    พบ {resultCount} คน
                </span>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                        ค้นหาชื่อหรือนามสกุล
                    </label>
                    <div className="relative">
                        <Search
                            size={17}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            type="text"
                            value={keyword}
                            onChange={(event) =>
                                onKeywordChange(event.target.value)
                            }
                            placeholder="พิมพ์ชื่อหรือนามสกุล..."
                            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>
                </div>

                <FilterSelect
                    label="แผนกวิชา"
                    value={departmentFilter}
                    options={departmentOptions}
                    onChange={onDepartmentChange}
                />

                <FilterSelect
                    label="ตำแหน่ง"
                    value={positionFilter}
                    options={positionOptions}
                    onChange={onPositionChange}
                />
            </div>

            {hasFilters && (
                <div className="mt-3 flex justify-end">
                    <button
                        type="button"
                        onClick={onClearFilters}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                    >
                        <SlidersHorizontal size={14} />
                        ล้างตัวกรอง
                    </button>
                </div>
            )}
        </section>
    );
}

function FilterSelect({ label, value, options, onChange }) {
    return (
        <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
                {label}
            </label>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
                <option value="">ทั้งหมด</option>
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
}

function SelectedTeachersPanel({
    entries,
    existingCount,
    newCount,
    onRemove,
}) {
    return (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="font-bold text-slate-800">
                        ครูในชุดและผลที่เลือก
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                        แสดงครูที่จัดสรรไว้แล้วและรายชื่อที่กำลังเลือกเพิ่ม
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                        จัดสรรแล้ว {existingCount} คน
                    </span>
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                        เลือกใหม่ {newCount} คน
                    </span>
                </div>
            </div>

            {!entries.length ? (
                <div className="mt-3 rounded-xl border border-dashed border-emerald-200 bg-white/70 px-4 py-6 text-center text-sm text-slate-500">
                    ชุดนี้ยังไม่มีครู และยังไม่ได้เลือกครูเพิ่ม
                </div>
            ) : (
                <div className="mt-3 space-y-2">
                    {entries.map(({ teacher, source }, index) => {
                        const existing = source === "existing";

                        return (
                            <article
                                key={`${source}-${teacher.id}`}
                                className={`rounded-xl border bg-white px-3 py-2.5 shadow-sm ${
                                    existing
                                        ? "border-slate-200"
                                        : "border-emerald-300 ring-1 ring-emerald-100"
                                }`}
                            >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                    <div className="flex min-w-0 flex-1 items-center gap-3">
                                        <div
                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                                                existing
                                                    ? "bg-slate-100 text-slate-600"
                                                    : "bg-emerald-100 text-emerald-700"
                                            }`}
                                        >
                                            {index + 1}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <div className="font-bold text-slate-800">
                                                    {teacher.name}
                                                </div>
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                                        existing
                                                            ? "bg-slate-100 text-slate-600"
                                                            : "bg-emerald-100 text-emerald-700"
                                                    }`}
                                                >
                                                    {existing
                                                        ? "จัดสรรแล้ว"
                                                        : "เลือกใหม่"}
                                                </span>
                                            </div>
                                            <div className="mt-0.5 text-xs text-slate-500">
                                                {teacher.position_label} · {teacher.department_name}
                                            </div>
                                        </div>
                                    </div>

                                    {!existing && (
                                        <button
                                            type="button"
                                            onClick={() => onRemove(teacher.id)}
                                            className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 ring-1 ring-red-100 hover:bg-red-50"
                                        >
                                            <Trash2 size={15} /> นำออก
                                        </button>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
}

function TeacherGroup({ group, teacherState, onToggle }) {
    return (
        <section className="overflow-hidden rounded-2xl border border-sky-200 bg-sky-50/20">
            <div className="flex items-center justify-between gap-3 border-b border-sky-200 bg-sky-50 px-4 py-3">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                        <UsersRound size={20} />
                    </div>
                    <div>
                        <h4 className="font-bold text-slate-800">
                            {group.label}
                        </h4>
                        <p className="text-xs text-slate-500">
                            บุคลากรครูในแผนกวิชา
                        </p>
                    </div>
                </div>

                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                    {group.teachers.length} คน
                </span>
            </div>

            <div className="grid grid-cols-1 gap-2 p-3 lg:grid-cols-2">
                {group.teachers.map((teacher) => {
                    const state = teacherState(teacher);
                    const selected = state.type === "selected";
                    const existing = state.type === "existing";
                    const disabled = [
                        "existing",
                        "other-team",
                        "evaluator",
                    ].includes(state.type);

                    return (
                        <button
                            key={teacher.id}
                            type="button"
                            onClick={() => !disabled && onToggle(teacher)}
                            disabled={disabled}
                            className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition ${
                                existing
                                    ? "cursor-default border-emerald-300 bg-emerald-50/50 ring-1 ring-emerald-100"
                                    : state.type === "other-team"
                                      ? "cursor-not-allowed border-amber-200 bg-amber-50/50 opacity-80"
                                      : state.type === "evaluator"
                                        ? "cursor-not-allowed border-red-200 bg-red-50/50 opacity-80"
                                        : selected
                                          ? "border-blue-400 bg-blue-50 ring-1 ring-blue-200"
                                          : "border-slate-200 bg-white hover:border-blue-300"
                            }`}
                        >
                            <span
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                    existing
                                        ? "border-emerald-600 bg-emerald-600 text-white"
                                        : selected
                                          ? "border-blue-600 bg-blue-600 text-white"
                                          : "border-slate-300 bg-white text-transparent"
                                }`}
                            >
                                <Check size={14} />
                            </span>

                            <span className="min-w-0 flex-1">
                                <span className="block font-bold text-slate-800">
                                    {teacher.name}
                                </span>
                                <span className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                    {teacher.position_label}
                                </span>

                                {!teacher.has_account && (
                                    <span className="ml-1 mt-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                                        ยังไม่มีบัญชี
                                    </span>
                                )}

                                {state.type !== "available" && (
                                    <span
                                        className={`ml-1 mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                            existing
                                                ? "bg-emerald-100 text-emerald-700"
                                                : state.type === "selected"
                                                  ? "bg-blue-100 text-blue-700"
                                                  : state.type === "evaluator"
                                                    ? "bg-red-100 text-red-700"
                                                    : "bg-amber-100 text-amber-700"
                                        }`}
                                    >
                                        {state.label}
                                    </span>
                                )}

                                {state.type === "evaluator" && (
                                    <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-red-600">
                                        <AlertTriangle size={13} />
                                        ป้องกันการประเมินตนเอง
                                    </span>
                                )}
                            </span>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}

function compareTeachers(left, right) {
    return (
        Number(left.department_sort ?? 9999) -
            Number(right.department_sort ?? 9999) ||
        Number(left.position_sort ?? 9999) -
            Number(right.position_sort ?? 9999) ||
        String(left.name || "").localeCompare(String(right.name || ""), "th")
    );
}
