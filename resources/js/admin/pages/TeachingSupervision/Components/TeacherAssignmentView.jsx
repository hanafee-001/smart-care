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

export default function TeacherAssignmentView({
    teachers = [],
    teams = [],
    canManage,
    form,
    onSubmit,
}) {
    const [keyword, setKeyword] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState("");
    const [positionFilter, setPositionFilter] = useState("");

    const unassignedTeachers = useMemo(
        () => teachers.filter((teacher) => !teacher.assignment?.is_active),
        [teachers]
    );

    const readyTeams = useMemo(
        () => teams.filter((team) => team.can_receive_assignments),
        [teams]
    );

    const selectedTeam = useMemo(
        () =>
            readyTeams.find(
                (team) => String(team.id) === String(form.data.team_id)
            ) || null,
        [readyTeams, form.data.team_id]
    );

    const teacherMap = useMemo(
        () =>
            new Map(
                unassignedTeachers.map((teacher) => [
                    String(teacher.id),
                    teacher,
                ])
            ),
        [unassignedTeachers]
    );

    const selectedTeacherIds = Array.isArray(form.data.teacher_ids)
        ? form.data.teacher_ids.map(String)
        : [];

    const selectedTeacherIdSet = useMemo(
        () => new Set(selectedTeacherIds),
        [selectedTeacherIds]
    );

    const selectedTeachers = useMemo(() => {
        return selectedTeacherIds
            .map((teacherId) => teacherMap.get(String(teacherId)))
            .filter(Boolean)
            .sort(compareTeachers);
    }, [selectedTeacherIds, teacherMap]);

    const selectedTeamEvaluatorIds = useMemo(
        () =>
            new Set(
                (selectedTeam?.evaluator_user_ids || []).map((userId) =>
                    String(userId)
                )
            ),
        [selectedTeam]
    );

    const conflictingTeachers = useMemo(() => {
        if (!selectedTeam) return [];

        return selectedTeachers.filter(
            (teacher) =>
                teacher.user_id &&
                selectedTeamEvaluatorIds.has(String(teacher.user_id))
        );
    }, [selectedTeachers, selectedTeam, selectedTeamEvaluatorIds]);

    const departmentOptions = useMemo(() => {
        const options = new Map();

        unassignedTeachers.forEach((teacher) => {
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
    }, [unassignedTeachers]);

    const positionOptions = useMemo(() => {
        const options = new Map();

        unassignedTeachers.forEach((teacher) => {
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
    }, [unassignedTeachers]);

    const filteredTeachers = useMemo(() => {
        const searchText = keyword.trim().toLocaleLowerCase("th-TH");

        return unassignedTeachers.filter((teacher) => {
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
    }, [
        unassignedTeachers,
        keyword,
        departmentFilter,
        positionFilter,
    ]);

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

    useEffect(() => {
        const validIds = new Set(
            unassignedTeachers.map((teacher) => String(teacher.id))
        );
        const nextIds = selectedTeacherIds.filter((id) => validIds.has(id));

        if (nextIds.length !== selectedTeacherIds.length) {
            form.setData("teacher_ids", nextIds);
        }
    }, [unassignedTeachers]);

    const isTeacherConflicted = (teacher) =>
        Boolean(
            selectedTeam &&
                teacher.user_id &&
                selectedTeamEvaluatorIds.has(String(teacher.user_id))
        );

    const toggleTeacher = (teacher) => {
        if (!canManage || isTeacherConflicted(teacher)) return;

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

    const canSubmit =
        canManage &&
        selectedTeachers.length > 0 &&
        Boolean(selectedTeam) &&
        conflictingTeachers.length === 0 &&
        !form.processing;

    return (
        <form onSubmit={onSubmit} className="space-y-5">
            <section className="rounded-2xl border border-blue-100 bg-slate-50 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h3 className="font-bold text-slate-800">
                            ค้นหาและเลือกครูที่ยังไม่ได้จัดสรร
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                            เลือกครูหลายคนก่อน แล้วกำหนดชุดคณะกรรมการปลายทาง
                        </p>
                    </div>

                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                        พบ {filteredTeachers.length} คน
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
                                    setKeyword(event.target.value)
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
                        onChange={setDepartmentFilter}
                    />

                    <FilterSelect
                        label="ตำแหน่ง"
                        value={positionFilter}
                        options={positionOptions}
                        onChange={setPositionFilter}
                    />
                </div>

                {hasFilters && (
                    <div className="mt-3 flex justify-end">
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                        >
                            <SlidersHorizontal size={14} />
                            ล้างตัวกรอง
                        </button>
                    </div>
                )}
            </section>

            <SelectedTeachersPanel
                teachers={selectedTeachers}
                selectedTeam={selectedTeam}
                conflictingTeacherIds={new Set(
                    conflictingTeachers.map((teacher) => String(teacher.id))
                )}
                onRemove={removeSelectedTeacher}
            />

            <TargetTeamPanel
                teams={readyTeams}
                selectedTeam={selectedTeam}
                selectedCount={selectedTeachers.length}
                conflictingCount={conflictingTeachers.length}
                canManage={canManage}
                processing={form.processing}
                teamId={form.data.team_id}
                onTeamChange={(teamId) => {
                    form.setData("team_id", teamId);
                    form.clearErrors();
                }}
                canSubmit={canSubmit}
            />

            {validationMessages.length > 0 && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {validationMessages.map((message, index) => (
                        <div key={`${message}-${index}`}>{message}</div>
                    ))}
                </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70">
                <div className="max-h-[55vh] space-y-4 overflow-y-auto p-3 md:p-4">
                    {groupedTeachers.length ? (
                        groupedTeachers.map((group) => (
                            <TeacherGroup
                                key={group.key}
                                group={group}
                                selectedTeacherIdSet={selectedTeacherIdSet}
                                selectedTeam={selectedTeam}
                                isTeacherConflicted={isTeacherConflicted}
                                canManage={canManage}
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
                                {unassignedTeachers.length
                                    ? "ไม่พบครู"
                                    : "จัดสรรครูครบทุกคนแล้ว"}
                            </div>
                            <div className="mt-1 text-sm text-slate-500">
                                {unassignedTeachers.length
                                    ? "ลองเปลี่ยนคำค้นหา แผนก หรือตำแหน่ง"
                                    : "ไม่มีครูที่รอการจัดสรรในรอบนี้"}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700">
                เมื่อเลือกชุดแล้ว ครูที่เป็นประธานหรือกรรมการในชุดนั้นจะเลือกไม่ได้ เพื่อป้องกันการประเมินตนเอง
            </div>
        </form>
    );
}

function SelectedTeachersPanel({
    teachers,
    selectedTeam,
    conflictingTeacherIds,
    onRemove,
}) {
    return (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="font-bold text-slate-800">ผลที่เลือก</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                        เรียงตามแผนก ตำแหน่งจริง และชื่อครู
                    </p>
                </div>

                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                    {teachers.length} คน
                </span>
            </div>

            {!teachers.length ? (
                <div className="mt-3 rounded-xl border border-dashed border-emerald-200 bg-white/70 px-4 py-6 text-center text-sm text-slate-500">
                    ยังไม่ได้เลือกครู
                </div>
            ) : (
                <div className="mt-3 space-y-2">
                    {teachers.map((teacher, index) => {
                        const conflicted = conflictingTeacherIds.has(
                            String(teacher.id)
                        );

                        return (
                            <article
                                key={teacher.id}
                                className={`rounded-xl border bg-white px-3 py-2.5 shadow-sm ${
                                    conflicted
                                        ? "border-red-300 ring-1 ring-red-100"
                                        : "border-emerald-200"
                                }`}
                            >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                    <div className="flex min-w-0 flex-1 items-center gap-3">
                                        <div
                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                                                conflicted
                                                    ? "bg-red-100 text-red-700"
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
                                                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                                                    เลือกแล้ว
                                                </span>
                                                {conflicted && (
                                                    <span className="rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-bold text-red-700">
                                                        เป็นผู้ประเมินใน {selectedTeam?.name}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="mt-0.5 text-xs text-slate-500">
                                                {teacher.position_label} · {teacher.department_name}
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => onRemove(teacher.id)}
                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 ring-1 ring-red-100 hover:bg-red-50"
                                    >
                                        <Trash2 size={15} /> นำออก
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
}

function TargetTeamPanel({
    teams,
    selectedTeam,
    selectedCount,
    conflictingCount,
    canManage,
    processing,
    teamId,
    onTeamChange,
    canSubmit,
}) {
    return (
        <section className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1 self-start">
                    <label className="mb-2 block text-sm font-bold text-slate-800">
                        กำหนดชุดคณะกรรมการปลายทาง
                    </label>
                    <select
                        value={teamId || ""}
                        onChange={(event) => onTeamChange(event.target.value)}
                        disabled={!canManage || processing || !teams.length}
                        className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <option value="">-- เลือกชุดคณะกรรมการ --</option>
                        {teams.map((team) => (
                            <option key={team.id} value={team.id}>
                                {team.name} — ครู {team.assignments_count || 0} คน
                            </option>
                        ))}
                    </select>

                    {selectedTeam && (
                        <div className="mt-2 text-xs text-slate-600">
                            ประธาน: {selectedTeam.chair_name || "-"} · ผู้ประเมิน {selectedTeam.evaluators_count || 0} คน
                        </div>
                    )}

                    {!teams.length && (
                        <div className="mt-2 text-xs font-semibold text-amber-700">
                            ยังไม่มีชุดคณะกรรมการที่พร้อมรับการจัดสรร
                        </div>
                    )}

                    {conflictingCount > 0 && (
                        <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-red-700">
                            <AlertTriangle size={14} />
                            มีครู {conflictingCount} คนเป็นผู้ประเมินในชุดนี้ กรุณานำออกหรือเลือกชุดอื่น
                        </div>
                    )}
                </div>


                <button
                    type="button"
                    disabled={!canSubmit}
                    className="
                        w-full rounded-xl bg-blue-600 px-5 py-3
                        text-sm font-bold text-white
                        hover:bg-blue-700
                        disabled:cursor-not-allowed disabled:opacity-50
                        lg:mt-[25px] lg:w-auto lg:min-w-[220px] lg:self-start
                    "
                >
                    {processing
                        ? "กำลังจัดสรร..."
                        : `จัดสรร ${selectedCount} คน`}
                </button>
            </div>
        </section>
    );
}

function TeacherGroup({
    group,
    selectedTeacherIdSet,
    selectedTeam,
    isTeacherConflicted,
    canManage,
    onToggle,
}) {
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
                            ครูที่ยังไม่ได้จัดสรร
                        </p>
                    </div>
                </div>

                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                    {group.teachers.length} คน
                </span>
            </div>

            <div className="grid grid-cols-1 gap-2 p-3 lg:grid-cols-2">
                {group.teachers.map((teacher) => {
                    const selected = selectedTeacherIdSet.has(
                        String(teacher.id)
                    );
                    const conflicted = isTeacherConflicted(teacher);
                    const disabled = !canManage || conflicted;

                    return (
                        <button
                            key={teacher.id}
                            type="button"
                            onClick={() => !disabled && onToggle(teacher)}
                            disabled={disabled}
                            className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition ${
                                conflicted
                                    ? "cursor-not-allowed border-red-200 bg-red-50/50 opacity-80"
                                    : selected
                                      ? "border-blue-400 bg-blue-50 ring-1 ring-blue-200"
                                      : "border-slate-200 bg-white hover:border-blue-300"
                            }`}
                        >
                            <span
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                    selected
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

                                {selected && (
                                    <span className="ml-1 mt-1 inline-flex rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                                        เลือกแล้ว
                                    </span>
                                )}

                                {conflicted && (
                                    <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-red-600">
                                        <AlertTriangle size={13} />
                                        เป็นผู้ประเมินใน {selectedTeam?.name}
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

function compareTeachers(left, right) {
    return (
        Number(left.department_sort ?? 9999) -
            Number(right.department_sort ?? 9999) ||
        Number(left.position_sort ?? 9999) -
            Number(right.position_sort ?? 9999) ||
        String(left.name || "").localeCompare(String(right.name || ""), "th")
    );
}
