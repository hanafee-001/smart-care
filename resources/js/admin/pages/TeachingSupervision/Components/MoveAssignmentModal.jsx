import { AlertTriangle, CheckCircle2, UsersRound } from "lucide-react";

import AdminFormModal from "@/admin/Components/AdminFormModal";

export default function MoveAssignmentModal({
    isOpen,
    form,
    assignment,
    teams = [],
    onClose,
    onSubmit,
}) {
    const formId = "teaching-supervision-move-assignment-form";
    const teacher = assignment?.teacher;

    return (
        <AdminFormModal
            isOpen={isOpen}
            title="ย้ายครูไปยังชุดคณะกรรมการอื่น"
            subtitle={teacher ? teacher.name : "เลือกชุดคณะกรรมการปลายทาง"}
            onClose={onClose}
            maxWidth="max-w-3xl"
            footer={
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
                        disabled={form.processing || !form.data.team_id}
                        className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:py-2"
                    >
                        {form.processing ? "กำลังย้าย..." : "ยืนยันการย้ายชุด"}
                    </button>
                </div>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="space-y-4">
                {teacher && (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <div className="font-bold text-slate-800">
                            {teacher.name}
                        </div>
                        <div className="mt-1 text-sm text-slate-500">
                            {teacher.position_label} · {teacher.department_name}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                            ชุดปัจจุบัน: {assignment?.team_name || "-"}
                        </div>
                    </div>
                )}

                <div className="space-y-2">
                    {teams.map((team) => {
                        const isCurrent =
                            String(team.id) === String(assignment?.team_id);
                        const isSelfEvaluator = Boolean(
                            teacher?.user_id &&
                                (team.evaluator_user_ids || [])
                                    .map(String)
                                    .includes(String(teacher.user_id))
                        );
                        const disabled =
                            isCurrent ||
                            !team.can_receive_assignments ||
                            isSelfEvaluator;
                        const selected =
                            String(form.data.team_id) === String(team.id);

                        return (
                            <button
                                key={team.id}
                                type="button"
                                disabled={disabled}
                                onClick={() =>
                                    !disabled &&
                                    form.setData("team_id", String(team.id))
                                }
                                className={`w-full rounded-2xl border p-4 text-left transition ${
                                    selected
                                        ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                                        : disabled
                                          ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60"
                                          : "border-slate-200 bg-white hover:border-blue-300"
                                }`}
                            >
                                <div className="flex items-start gap-3">
                                    <div
                                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                            selected
                                                ? "bg-blue-600 text-white"
                                                : "bg-blue-100 text-blue-700"
                                        }`}
                                    >
                                        {selected ? (
                                            <CheckCircle2 size={20} />
                                        ) : (
                                            <UsersRound size={20} />
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="font-bold text-slate-800">
                                            {team.name}
                                        </div>
                                        <div className="mt-1 text-xs text-slate-500">
                                            ประธาน: {team.chair_name || "ยังไม่มี"} · ครูในชุด {team.assignments_count || 0} คน
                                        </div>

                                        {isCurrent && (
                                            <div className="mt-1 text-xs font-semibold text-slate-500">
                                                ชุดปัจจุบัน
                                            </div>
                                        )}

                                        {!team.can_receive_assignments && !isCurrent && (
                                            <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-amber-700">
                                                <AlertTriangle size={13} />
                                                ชุดยังไม่พร้อมรับการจัดสรร
                                            </div>
                                        )}

                                        {isSelfEvaluator && (
                                            <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-red-600">
                                                <AlertTriangle size={13} />
                                                ครูคนนี้เป็นผู้ประเมินในชุด
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>

                {form.errors.team_id && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {form.errors.team_id}
                    </div>
                )}
            </form>
        </AdminFormModal>
    );
}
