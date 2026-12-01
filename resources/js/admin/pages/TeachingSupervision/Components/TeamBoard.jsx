import {
    ArrowDown,
    ArrowUp,
    CheckCircle2,
    Edit3,
    Plus,
    ShieldCheck,
    Trash2,
    UserMinus,
    UsersRound,
} from "lucide-react";

export default function TeamBoard({
    teams = [],
    canManage,
    canDeleteTeams,
    actionProcessing,
    onCreateMember,
    onEditTeam,
    onEditMember,
    onRemoveMember,
    onDeleteTeam,
    onMoveTeam,
}) {
    return (
        <div className="space-y-6">
            {teams.map((team, teamIndex) => {
                const activeMembers = (team.members || []).filter(
                    (member) => member.is_active
                );
                const removedMembers = (team.members || []).filter(
                    (member) => !member.is_active
                );

                return (
                    <section
                        key={team.id}
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm border-l-blue-500"
                    >
                        <div className="border-b border-blue-200 border-l-[5px] border-l-blue-600 bg-blue-50 px-5 py-4 md:px-6">
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                <div className="flex min-w-0 items-start gap-3">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
                                        <UsersRound size={23} />
                                    </div>

                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="text-lg font-bold text-slate-800">
                                                {team.name}
                                            </h3>
                                            <TeamStatusBadge
                                                isActive={team.is_active}
                                            />
                                        </div>

                                        {team.description && (
                                            <p className="mt-1 text-sm text-slate-500">
                                                {team.description}
                                            </p>
                                        )}

                                        <div className="mt-2 flex flex-wrap gap-2 text-xs">
                                            <CountBadge
                                                label="สมาชิก"
                                                value={team.members_count}
                                            />
                                            <CountBadge
                                                label="ผู้ประเมิน"
                                                value={team.evaluators_count}
                                            />
                                            <CountBadge
                                                label="ครูที่จัดสรร"
                                                value={team.assignments_count}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {canManage && (
                                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onMoveTeam(team, "up")
                                            }
                                            disabled={
                                                actionProcessing ||
                                                teamIndex === 0
                                            }
                                            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                                            title="เลื่อนขึ้น"
                                        >
                                            <ArrowUp size={16} />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                onMoveTeam(team, "down")
                                            }
                                            disabled={
                                                actionProcessing ||
                                                teamIndex === teams.length - 1
                                            }
                                            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                                            title="เลื่อนลง"
                                        >
                                            <ArrowDown size={16} />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onEditTeam(team)}
                                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-200"
                                        >
                                            <Edit3 size={16} /> แก้ไขชุด
                                        </button>

                                        {canDeleteTeams && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onDeleteTeam(team)
                                                }
                                                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-100 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-200"
                                            >
                                                <Trash2 size={16} /> ลบชุด
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="p-4 md:p-5">
                            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <h4 className="font-bold text-slate-800">
                                        สมาชิกคณะกรรมการ
                                    </h4>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        ประธานและกรรมการให้คะแนนได้ ส่วนเลขานุการติดตามงานแต่ไม่ให้คะแนน
                                    </p>
                                </div>

                                {canManage && (
                                    <button
                                        type="button"
                                        onClick={() => onCreateMember(team)}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                                    >
                                        <Plus size={16} /> เพิ่มสมาชิก
                                    </button>
                                )}
                            </div>

                            {!team.has_chair && (
                                <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
                                    ชุดนี้ยังไม่มีประธานกรรมการ
                                </div>
                            )}

                            {activeMembers.length ? (
                                <MemberList
                                    team={team}
                                    members={activeMembers}
                                    canManage={canManage}
                                    onEditMember={onEditMember}
                                    onRemoveMember={onRemoveMember}
                                />
                            ) : (
                                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                                    ยังไม่มีสมาชิกในชุดนี้
                                </div>
                            )}

                            {removedMembers.length > 0 && (
                                <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50">
                                    <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-slate-600">
                                        ประวัติสมาชิกที่ถูกถอดออก ({removedMembers.length})
                                    </summary>
                                    <div className="border-t border-slate-200 px-4 py-3">
                                        <div className="space-y-2">
                                            {removedMembers.map((member) => (
                                                <div
                                                    key={member.id}
                                                    className="rounded-xl bg-white px-3 py-2 text-sm text-slate-500"
                                                >
                                                    <div className="font-semibold text-slate-700">
                                                        {member.user?.name || "-"}
                                                    </div>
                                                    <div className="mt-0.5 text-xs">
                                                        {member.member_role_label}
                                                        {member.removal_reason
                                                            ? ` · เหตุผล: ${member.removal_reason}`
                                                            : ""}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </details>
                            )}
                        </div>
                    </section>
                );
            })}
        </div>
    );
}

function MemberList({
    team,
    members,
    canManage,
    onEditMember,
    onRemoveMember,
}) {
    return (
        <div className="space-y-3">
            {members.map((member) => (
                <article
                    key={member.id}
                    className={`
                        rounded-2xl border p-4 transition
                        ${getMemberCardClass(member.member_role)}
                    `}
                >
                    <div className="flex flex-col gap-3 md:flex-row md:items-center">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                            <div 
                                className={`
                                    flex h-12 w-12 shrink-0 items-center justify-center
                                    rounded-full text-sm font-bold
                                    ${getMemberAvatarClass(member.member_role)}
                                `}
                            >
                                {(member.user?.name || "?").charAt(0)}
                            </div>

                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h5 className="font-bold text-slate-800">
                                        {member.user?.name || "-"}
                                    </h5>
                                    <RoleBadge member={member} />
                                </div>

                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <p className="truncate text-slate-500">
                                        {member.user?.position_label || "-"}
                                    </p>
                                    {member.can_evaluate ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 font-semibold text-emerald-700">
                                            <CheckCircle2 size={13} /> ให้คะแนนได้
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 font-semibold text-slate-500">
                                            ติดตามงาน ไม่ให้คะแนน
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {canManage && (
                            <div className="grid grid-cols-2 gap-2 md:ml-auto md:flex md:shrink-0">
                                <button
                                    type="button"
                                    onClick={() => onEditMember(team, member)}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-100 px-4 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-200"
                                >
                                    <Edit3 size={14} /> แก้ไข
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onRemoveMember(team, member)}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                                >
                                    <UserMinus size={14} /> ถอดออก
                                </button>
                            </div>
                        )}
                    </div>
                </article>
            ))}
        </div>
    );
}

function TeamStatusBadge({ isActive }) {
    return (
        <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                isActive
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-200 text-slate-500"
            }`}
        >
            {isActive ? "ใช้งาน" : "ปิดใช้งาน"}
        </span>
    );
}

function CountBadge({ label, value }) {
    return (
        <span className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-600 ring-1 ring-slate-200">
            {label} {value}
        </span>
    );
}

function RoleBadge({ member }) {
    const classes = {
        chair: "bg-violet-100 text-violet-700",
        member: "bg-blue-100 text-blue-700",
        secretary: "bg-orange-100 text-orange-700",
    };

    return (
        <span
            className={`
                inline-flex shrink-0 items-center rounded-full gap-1 px-3 py-1 text-xs font-bold
                ${getMemberRoleBadgeClass(member.member_role)}
            `}

        >
            {member.member_role === "chair" && <ShieldCheck size={14} />}
            {member.member_role_label}
        </span>
    );
}

function getMemberCardClass(memberRole) {
    if (memberRole === "chair") {
        return "border-violet-200 bg-violet-50/80 ring-1 ring-violet-100";
    }

    if (memberRole === "secretary") {
        return "border-amber-200 bg-amber-50/60";
    }

    return "border-slate-200 bg-white";
}

function getMemberAvatarClass(memberRole) {
    if (memberRole === "chair") {
        return "bg-violet-200 text-violet-800";
    }

    if (memberRole === "secretary") {
        return "bg-amber-200 text-amber-800";
    }

    return "bg-slate-100 text-slate-700";
}

function getMemberRoleBadgeClass(memberRole) {
    if (memberRole === "chair") {
        return "bg-violet-200 text-violet-800";
    }

    if (memberRole === "secretary") {
        return "bg-amber-200 text-amber-800";
    }

    return "bg-blue-100 text-blue-700";
}