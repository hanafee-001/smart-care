import { useMemo, useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";
import { Plus, UsersRound } from "lucide-react";

import AdminLayout from "@/admin/layouts/AdminLayout";
import PageCard from "@/admin/Components/PageCard";
import PageHeader from "@/admin/Components/PageHeader";
import ConfirmDeleteModal from "@/admin/Components/ConfirmDeleteModal";

import TeachingSupervisionTabs from "./Components/TeachingSupervisionTabs";
import TeamCycleSelector from "./Components/TeamCycleSelector";
import TeamBoard from "./Components/TeamBoard";
import TeamFormModal from "./Components/TeamFormModal";
import TeamMemberFormModal from "./Components/TeamMemberFormModal";
import RemoveTeamMemberModal from "./Components/RemoveTeamMemberModal";

const teamFormDefaults = {
    name: "",
    description: "",
    is_active: true,
};

const memberFormDefaults = {
    members: [],
    user_id: "",
    member_role: "member",
};

const removeMemberFormDefaults = {
    removal_reason: "",
};

export default function Teams({
    cycles = [],
    selectedCycle,
    eligibleUsers = [],
    memberRoleOptions = [],
}) {
    const { flash } = usePage().props;

    const [teamModalOpen, setTeamModalOpen] = useState(false);
    const [memberModalOpen, setMemberModalOpen] = useState(false);
    const [removeMemberModalOpen, setRemoveMemberModalOpen] = useState(false);
    const [editingTeam, setEditingTeam] = useState(null);
    const [selectedTeam, setSelectedTeam] = useState(null);
    const [editingMember, setEditingMember] = useState(null);
    const [removeMemberTarget, setRemoveMemberTarget] = useState(null);
    const [deleteTeamTarget, setDeleteTeamTarget] = useState(null);
    const [actionProcessing, setActionProcessing] = useState(false);

    const teamForm = useForm(teamFormDefaults);
    const memberForm = useForm(memberFormDefaults);
    const removeMemberForm = useForm(removeMemberFormDefaults);

    const activeTeams = selectedCycle?.teams || [];

    const availableUsers = useMemo(() => {
        if (!selectedTeam) return eligibleUsers;

        const currentMemberId = editingMember?.id || null;
        const usedUserIds = new Set(
            (selectedTeam.members || [])
                .filter((member) => {
                    if (member.id === currentMemberId) return false;
                    return editingMember ? true : member.is_active;
                })
                .map((member) => String(member.user_id))
        );

        return eligibleUsers.filter(
            (user) => !usedUserIds.has(String(user.id))
        );
    }, [eligibleUsers, selectedTeam, editingMember]);

    const handleCycleChange = (cycleId) => {
        router.get(
            "/admin/teaching-supervision/teams",
            { cycle_id: cycleId || undefined },
            {
                preserveState: false,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    const openCreateTeam = () => {
        teamForm.clearErrors();
        teamForm.setData(teamFormDefaults);
        setEditingTeam(null);
        setTeamModalOpen(true);
    };

    const openEditTeam = (team) => {
        teamForm.clearErrors();
        teamForm.setData({
            name: team.name || "",
            description: team.description || "",
            is_active: Boolean(team.is_active),
        });
        setEditingTeam(team);
        setTeamModalOpen(true);
    };

    const closeTeamModal = () => {
        setTeamModalOpen(false);
        setEditingTeam(null);
        teamForm.reset();
        teamForm.clearErrors();
    };

    const submitTeam = (event) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: closeTeamModal,
        };

        if (editingTeam) {
            teamForm.put(
                `/admin/teaching-supervision/teams/${editingTeam.id}`,
                options
            );
            return;
        }

        teamForm.post(
            `/admin/teaching-supervision/cycles/${selectedCycle.id}/teams`,
            options
        );
    };

    const openCreateMember = (team) => {
        setSelectedTeam(team);
        setEditingMember(null);
        memberForm.clearErrors();
        memberForm.setData(memberFormDefaults);
        setMemberModalOpen(true);
    };

    const openEditMember = (team, member) => {
        setSelectedTeam(team);
        setEditingMember(member);
        memberForm.clearErrors();
        memberForm.setData({
            members: [],
            user_id: String(member.user_id || ""),
            member_role: member.member_role || "member",
        });
        setMemberModalOpen(true);
    };

    const closeMemberModal = () => {
        setMemberModalOpen(false);
        setSelectedTeam(null);
        setEditingMember(null);
        memberForm.reset();
        memberForm.clearErrors();
    };

    const submitMember = (event) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: closeMemberModal,
        };

        if (editingMember) {
            memberForm.put(
                `/admin/teaching-supervision/team-members/${editingMember.id}`,
                options
            );
            return;
        }

        memberForm.post(
            `/admin/teaching-supervision/teams/${selectedTeam.id}/members`,
            options
        );
    };

    const openRemoveMember = (team, member) => {
        setSelectedTeam(team);
        setRemoveMemberTarget(member);
        removeMemberForm.clearErrors();
        removeMemberForm.setData(removeMemberFormDefaults);
        setRemoveMemberModalOpen(true);
    };

    const closeRemoveMemberModal = () => {
        setRemoveMemberModalOpen(false);
        setSelectedTeam(null);
        setRemoveMemberTarget(null);
        removeMemberForm.reset();
        removeMemberForm.clearErrors();
    };

    const submitRemoveMember = (event) => {
        event.preventDefault();

        removeMemberForm.patch(
            `/admin/teaching-supervision/team-members/${removeMemberTarget.id}/remove`,
            {
                preserveScroll: true,
                onSuccess: closeRemoveMemberModal,
            }
        );
    };

    const confirmDeleteTeam = () => {
        if (!deleteTeamTarget || actionProcessing) return;

        setActionProcessing(true);
        router.delete(
            `/admin/teaching-supervision/teams/${deleteTeamTarget.id}`,
            {
                preserveScroll: true,
                onSuccess: () => setDeleteTeamTarget(null),
                onFinish: () => setActionProcessing(false),
            }
        );
    };

    const moveTeam = (team, direction) => {
        if (actionProcessing) return;

        setActionProcessing(true);
        router.patch(
            `/admin/teaching-supervision/teams/${team.id}/move`,
            { direction },
            {
                preserveScroll: true,
                onFinish: () => setActionProcessing(false),
            }
        );
    };

    return (
        <div className="space-y-5">
            <PageHeader
                title="นิเทศการสอน"
                description="สร้างชุดคณะกรรมการ กำหนดประธาน กรรมการ และเลขานุการของแต่ละรอบนิเทศ"
                flash={flash}
            />

            {flash?.error && (
                <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 shadow-sm">
                    {flash.error}
                </div>
            )}

            <PageCard className="space-y-5">
                <TeachingSupervisionTabs activeTab="teams" />

                <TeamCycleSelector
                    cycles={cycles}
                    selectedCycle={selectedCycle}
                    onCycleChange={handleCycleChange}
                />

                {!selectedCycle ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
                        กรุณาสร้างหรือเลือกรอบนิเทศก่อนจัดชุดคณะกรรมการ
                    </div>
                ) : (
                    <>
                        <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-4">
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                <div>
                                    <h2 className="font-bold text-slate-800">
                                        {selectedCycle.name}
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-600">
                                        {selectedCycle.academic_term_label} · สถานะ {selectedCycle.status_label}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        {activeTeams.length} ชุดคณะกรรมการ · รองรับบุคลากรหนึ่งคนอยู่ได้หลายชุด
                                    </p>
                                </div>

                                {selectedCycle.can_manage && (
                                    <button
                                        type="button"
                                        onClick={openCreateTeam}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                                    >
                                        <Plus size={17} /> เพิ่มชุดคณะกรรมการ
                                    </button>
                                )}
                            </div>
                        </div>

                        {activeTeams.length ? (
                            <TeamBoard
                                teams={activeTeams}
                                canManage={selectedCycle.can_manage}
                                canDeleteTeams={selectedCycle.can_delete_teams}
                                actionProcessing={actionProcessing}
                                onCreateMember={openCreateMember}
                                onEditTeam={openEditTeam}
                                onEditMember={openEditMember}
                                onRemoveMember={openRemoveMember}
                                onDeleteTeam={setDeleteTeamTarget}
                                onMoveTeam={moveTeam}
                            />
                        ) : (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
                                <UsersRound
                                    size={38}
                                    className="mx-auto text-slate-300"
                                />
                                <h3 className="mt-3 font-bold text-slate-700">
                                    ยังไม่มีชุดคณะกรรมการ
                                </h3>
                                <p className="mt-1 text-sm text-slate-500">
                                    เริ่มจากสร้างชุดที่ 1 แล้วเพิ่มประธาน กรรมการ และเลขานุการ
                                </p>
                            </div>
                        )}
                    </>
                )}
            </PageCard>

            <TeamFormModal
                isOpen={teamModalOpen}
                form={teamForm}
                editing={editingTeam}
                onClose={closeTeamModal}
                onSubmit={submitTeam}
            />

            <TeamMemberFormModal
                isOpen={memberModalOpen}
                form={memberForm}
                team={selectedTeam}
                editing={editingMember}
                users={availableUsers}
                roleOptions={memberRoleOptions}
                onClose={closeMemberModal}
                onSubmit={submitMember}
            />

            <RemoveTeamMemberModal
                isOpen={removeMemberModalOpen}
                form={removeMemberForm}
                team={selectedTeam}
                member={removeMemberTarget}
                onClose={closeRemoveMemberModal}
                onSubmit={submitRemoveMember}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTeamTarget}
                title="ยืนยันการลบชุดคณะกรรมการ"
                message={`ต้องการลบ “${deleteTeamTarget?.name || ""}” และสมาชิกภายในชุดหรือไม่?`}
                processing={actionProcessing}
                onClose={() =>
                    !actionProcessing && setDeleteTeamTarget(null)
                }
                onConfirm={confirmDeleteTeam}
            />
        </div>
    );
}

Teams.layout = (page) => (
    <AdminLayout title="ชุดคณะกรรมการนิเทศ">{page}</AdminLayout>
);
