import { UsersRound } from "lucide-react";

import StudentGroupTabs from "./StudentGroupTabs";
import StudentSelectionTable from "./StudentSelectionTable";
import EnrollmentActionBar from "./EnrollmentActionBar";
import { getWeekDayLabel } from "@/utils/schoolDays";

export default function EnrollmentStudentPanel({
    selectedSchedule,
    groups,
    activeGroup,
    students,
    selectedStudentIds,
    processing,
    isSelected,
    getStudentEnrollment,
    onActiveGroupChange,
    onToggleStudent,
    onSelectAll,
    onClearSelected,
    onSubmitSelected,
    onSubmitWholeGroup,
    onReloadSchedules,
}) {
    return (
        <div
            id="enrollment-student-panel"
            className="scroll-mt-24 rounded-2xl bg-white shadow-xl"
        >
            <div className="border-b p-4">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div className="min-w-0">
                        <div className="line-clamp-2 text-lg font-bold text-slate-800">
                            {selectedSchedule.subject?.name_th || "-"}
                        </div>

                        <div className="mt-2 flex flex-wrap gap-2 text-sm text-slate-500">
                            {selectedSchedule.schedules?.length > 0 ? (
                                selectedSchedule.schedules.map((schedule) => (
                                    <span
                                        key={schedule.id}
                                        className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600"
                                    >
                                        วัน
                                        {getWeekDayLabel(
                                            schedule.day_of_week,
                                            schedule.day_of_week
                                        )}{" "}
                                        / คาบ {schedule.period_start}-
                                        {schedule.period_end}
                                        {schedule.room
                                            ? ` / ห้อง ${schedule.room}`
                                            : " / ห้อง -"}
                                    </span>
                                ))
                            ) : (
                                <span>คาบ - / ห้อง -</span>
                            )}
                        </div>
                    </div>

                    <div id="enrollment-action-bar" className="scroll-mt-24">
                        <EnrollmentActionBar
                            selectedCount={selectedStudentIds.length}
                            studentsCount={students.length}
                            processing={processing}
                            onSelectAll={onSelectAll}
                            onClearSelected={onClearSelected}
                            onSubmitSelected={onSubmitSelected}
                            onSubmitWholeGroup={onSubmitWholeGroup}
                        />
                    </div>
                </div>
            </div>

            <StudentGroupTabs
                groups={groups}
                activeGroup={activeGroup}
                onActiveGroupChange={onActiveGroupChange}
            />

            <div className="p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <UsersRound size={18} />
                    รายชื่อนักเรียน: {activeGroup?.name_th || "-"}
                </div>

                <StudentSelectionTable
                    students={students}
                    activeGroup={activeGroup}
                    isSelected={isSelected}
                    getStudentEnrollment={getStudentEnrollment}
                    onToggleStudent={onToggleStudent}
                    onReloadSchedules={onReloadSchedules}
                />
            </div>
        </div>
    );
}