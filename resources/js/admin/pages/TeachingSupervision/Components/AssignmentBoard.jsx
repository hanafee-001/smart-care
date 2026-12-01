import {
    AlertTriangle,
    ArrowRightLeft,
    CheckCircle2,
    Plus,
    UserMinus,
    UsersRound,
} from "lucide-react";

export default function AssignmentBoard({
    teams = [],
    teachers = [],
    canManage,
    hasFilters = false,
    onCreateAssignments,
    onMoveAssignment,
    onCancelAssignment,
}) {
    const assignedByTeam = new Map();

    teams.forEach((team) => {
        assignedByTeam.set(
            String(team.id),
            teachers.filter(
                (teacher) =>
                    teacher.assignment?.is_active &&
                    String(teacher.assignment.team_id) === String(team.id)
            )
        );
    });

    return (
        <div className="space-y-6">
            {teams.map((team) => (
                <TeamAssignmentSection
                    key={team.id}
                    team={team}
                    teachers={assignedByTeam.get(String(team.id)) || []}
                    canManage={canManage}
                    hasFilters={hasFilters}
                    onCreateAssignments={onCreateAssignments}
                    onMoveAssignment={onMoveAssignment}
                    onCancelAssignment={onCancelAssignment}
                />
            ))}
        </div>
    );
}

function TeamAssignmentSection({
    team,
    teachers,
    canManage,
    hasFilters,
    onCreateAssignments,
    onMoveAssignment,
    onCancelAssignment,
}) {
    return (
        <section className="overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
            <div className="border-b border-blue-200 border-l-[5px] border-l-blue-600 bg-blue-50 px-5 py-4 md:px-6">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
                            <UsersRound size={23} />
                        </div>

                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-lg font-bold text-slate-800">
                                    {team.name}
                                </h3>
                                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                                    ครู {team.assignments_count || 0} คน
                                </span>
                            </div>

                            <p className="mt-1 text-sm text-slate-600">
                                ประธาน: {team.chair_name || "ยังไม่มีประธาน"}
                            </p>

                            {!!team.evaluator_names?.length && (
                                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                                    ผู้ประเมิน: {team.evaluator_names.join(", ")}
                                </p>
                            )}
                        </div>
                    </div>

                    {canManage && team.can_receive_assignments && (
                        <button
                            type="button"
                            onClick={() => onCreateAssignments(team)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                        >
                            <Plus size={17} /> จัดสรรครูเพิ่ม
                        </button>
                    )}
                </div>
            </div>

            <div className="p-4 md:p-5">
                {!team.can_receive_assignments && (
                    <div className="mb-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">
                        <AlertTriangle size={17} />
                        ชุดนี้ยังไม่พร้อมรับการจัดสรร กรุณาตรวจสอบประธานและผู้ประเมิน
                    </div>
                )}

                {!teachers.length ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                        {hasFilters
                            ? "ไม่พบครูในชุดนี้ตามตัวกรอง"
                            : "ยังไม่มีครูในชุดนี้"}
                    </div>
                ) : (
                    <div className="space-y-3">
                        {teachers.map((teacher) => (
                            <TeacherAssignmentRow
                                key={teacher.id}
                                teacher={teacher}
                                canManage={canManage}
                                onMoveAssignment={onMoveAssignment}
                                onCancelAssignment={onCancelAssignment}
                            />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

function TeacherAssignmentRow({
    teacher,
    canManage,
    onMoveAssignment,
    onCancelAssignment,
}) {
    const assignment = teacher.assignment;
    const locked = Boolean(assignment?.has_submission);

    return (
        <article className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                        {(teacher.name || "?").charAt(0)}
                    </div>

                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-bold text-slate-800">
                                {teacher.name}
                            </h4>

                            {locked ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700">
                                    <CheckCircle2 size={13} /> ส่งข้อมูลแล้ว
                                </span>
                            ) : (
                                <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-700">
                                    จัดสรรแล้ว
                                </span>
                            )}

                            {!teacher.has_account && (
                                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
                                    ยังไม่มีบัญชีผู้ใช้
                                </span>
                            )}
                        </div>

                        <p className="mt-1 text-sm text-slate-500">
                            {teacher.position_label} · {teacher.department_name}
                        </p>
                    </div>
                </div>

                {canManage && (
                    <div className="grid grid-cols-2 gap-2 md:ml-auto md:flex md:shrink-0">
                        <button
                            type="button"
                            disabled={locked}
                            onClick={() => onMoveAssignment(teacher)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-100 px-4 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                            <ArrowRightLeft size={14} /> ย้ายชุด
                        </button>

                        <button
                            type="button"
                            disabled={locked}
                            onClick={() => onCancelAssignment(teacher)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                            <UserMinus size={14} /> ยกเลิก
                        </button>
                    </div>
                )}
            </div>
        </article>
    );
}
