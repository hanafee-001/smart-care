import { useMemo, useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";
import { Search, SlidersHorizontal, UserRoundCheck } from "lucide-react";

import AdminLayout from "@/admin/layouts/AdminLayout";
import PageCard from "@/admin/Components/PageCard";
import PageHeader from "@/admin/Components/PageHeader";
import ConfirmActionModal from "@/admin/Components/ConfirmActionModal";

import TeachingSupervisionTabs from "./Components/TeachingSupervisionTabs";
import AssignmentCycleSelector from "./Components/AssignmentCycleSelector";
import AssignmentSummary from "./Components/AssignmentSummary";
import AssignmentViewTabs from "./Components/AssignmentViewTabs";
import AssignmentBoard from "./Components/AssignmentBoard";
import AssignmentFormModal from "./Components/AssignmentFormModal";
import TeacherAssignmentView from "./Components/TeacherAssignmentView";
import MoveAssignmentModal from "./Components/MoveAssignmentModal";

const assignmentFormDefaults = {
    team_id: "",
    teacher_ids: [],
};

const moveFormDefaults = {
    team_id: "",
};

export default function Assignments({ cycles = [], selectedCycle }) {
    const page = usePage();
    const { flash } = page.props;

    const assignmentView = useMemo(() => {
        const queryString = String(page.url || "").split("?")[1] || "";
        const params = new URLSearchParams(queryString);

        return params.get("view") === "teachers" ? "teachers" : "teams";
    }, [page.url]);

    const [keyword, setKeyword] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState("");
    const [positionFilter, setPositionFilter] = useState("");
    const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
    const [moveModalOpen, setMoveModalOpen] = useState(false);
    const [selectedTeam, setSelectedTeam] = useState(null);
    const [moveTarget, setMoveTarget] = useState(null);
    const [cancelTarget, setCancelTarget] = useState(null);
    const [actionProcessing, setActionProcessing] = useState(false);

    const assignmentForm = useForm(assignmentFormDefaults);
    const teacherAssignmentForm = useForm(assignmentFormDefaults);
    const moveForm = useForm(moveFormDefaults);

    const teachers = selectedCycle?.teachers || [];
    const teams = selectedCycle?.teams || [];

    const assignedTeachers = useMemo(
        () => teachers.filter((teacher) => teacher.assignment?.is_active),
        [teachers]
    );

    const departmentOptions = useMemo(() => {
        const options = new Map();

        assignedTeachers.forEach((teacher) => {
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
    }, [assignedTeachers]);

    const positionOptions = useMemo(() => {
        const options = new Map();

        assignedTeachers.forEach((teacher) => {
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
    }, [assignedTeachers]);

    const filteredAssignedTeachers = useMemo(() => {
        const searchText = keyword.trim().toLocaleLowerCase("th-TH");

        return assignedTeachers.filter((teacher) => {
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
        assignedTeachers,
        keyword,
        departmentFilter,
        positionFilter,
    ]);

    const handleCycleChange = (cycleId) => {
        router.get(
            "/admin/teaching-supervision/assignments",
            {
                cycle_id: cycleId || undefined,
                view: assignmentView,
            },
            {
                preserveState: false,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    const handleViewChange = (view) => {
        router.get(
            "/admin/teaching-supervision/assignments",
            {
                cycle_id: selectedCycle?.id || undefined,
                view,
            },
            {
                preserveState: false,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    const openAssignmentModal = (team) => {
        setSelectedTeam(team);
        assignmentForm.clearErrors();
        assignmentForm.setData({
            team_id: String(team.id),
            teacher_ids: [],
        });
        setAssignmentModalOpen(true);
    };

    const closeAssignmentModal = () => {
        setAssignmentModalOpen(false);
        setSelectedTeam(null);
        assignmentForm.reset();
        assignmentForm.clearErrors();
    };

    const submitAssignments = (event) => {
        event.preventDefault();

        assignmentForm.post(
            `/admin/teaching-supervision/cycles/${selectedCycle.id}/assignments`,
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: closeAssignmentModal,
            }
        );
    };

    const submitTeacherAssignments = (event) => {
        event.preventDefault();

        teacherAssignmentForm.post(
            `/admin/teaching-supervision/cycles/${selectedCycle.id}/assignments`,
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    teacherAssignmentForm.setData(assignmentFormDefaults);
                    teacherAssignmentForm.clearErrors();
                },
            }
        );
    };

    const openMoveModal = (teacher) => {
        setMoveTarget({
            assignment: teacher.assignment,
            teacher,
            team_id: teacher.assignment?.team_id,
            team_name: teacher.assignment?.team_name,
        });
        moveForm.clearErrors();
        moveForm.setData(moveFormDefaults);
        setMoveModalOpen(true);
    };

    const closeMoveModal = () => {
        setMoveModalOpen(false);
        setMoveTarget(null);
        moveForm.reset();
        moveForm.clearErrors();
    };

    const submitMove = (event) => {
        event.preventDefault();

        if (!moveTarget?.assignment?.id) return;

        moveForm.patch(
            `/admin/teaching-supervision/assignments/${moveTarget.assignment.id}/move`,
            {
                preserveScroll: true,
                onSuccess: closeMoveModal,
            }
        );
    };

    const confirmCancelAssignment = () => {
        if (!cancelTarget?.assignment?.id || actionProcessing) return;

        setActionProcessing(true);

        router.patch(
            `/admin/teaching-supervision/assignments/${cancelTarget.assignment.id}/cancel`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => setCancelTarget(null),
                onFinish: () => setActionProcessing(false),
            }
        );
    };

    const clearFilters = () => {
        setKeyword("");
        setDepartmentFilter("");
        setPositionFilter("");
    };

    const hasFilters = Boolean(
        keyword || departmentFilter || positionFilter
    );

    return (
        <div className="space-y-5">
            <PageHeader
                title="นิเทศการสอน"
                description="จัดสรรครูผู้รับการนิเทศให้ชุดคณะกรรมการ และกระจายภาระงานของแต่ละชุด"
                flash={flash}
            />

            {flash?.error && (
                <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 shadow-sm">
                    {flash.error}
                </div>
            )}

            <PageCard className="space-y-5">
                <TeachingSupervisionTabs activeTab="assignments" />

                <AssignmentCycleSelector
                    cycles={cycles}
                    selectedCycle={selectedCycle}
                    onCycleChange={handleCycleChange}
                />

                {!selectedCycle ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
                        กรุณาสร้างหรือเลือกรอบนิเทศก่อนจัดสรรครู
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
                                        ครูหนึ่งคนอยู่ได้หนึ่งชุดต่อหนึ่งรอบ และระบบป้องกันผู้ประเมินประเมินตนเอง
                                    </p>
                                </div>

                                {!selectedCycle.can_manage_assignments && (
                                    <span className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-600 ring-1 ring-slate-200">
                                        ปิดการแก้ไขการจัดสรรแล้ว
                                    </span>
                                )}
                            </div>
                        </div>

                        <AssignmentSummary cycle={selectedCycle} />

                        <AssignmentViewTabs
                            activeView={assignmentView}
                            onChange={handleViewChange}
                        />

                        {selectedCycle.without_account_count > 0 && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                                มีครู {selectedCycle.without_account_count} คนที่ยังไม่มีบัญชีผู้ใช้ สามารถจัดสรรได้ แต่ต้องสร้างบัญชีก่อนเข้าใช้งานฝั่งครู
                            </div>
                        )}

                        {!teams.length ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
                                <h3 className="font-bold text-slate-700">
                                    ยังไม่มีชุดคณะกรรมการ
                                </h3>
                                <p className="mt-1 text-sm text-slate-500">
                                    กรุณาสร้างชุดคณะกรรมการและกำหนดประธานก่อนจัดสรรครู
                                </p>
                            </div>
                        ) : assignmentView === "teachers" ? (
                            <TeacherAssignmentView
                                teachers={teachers}
                                teams={teams}
                                canManage={
                                    selectedCycle.can_manage_assignments
                                }
                                form={teacherAssignmentForm}
                                onSubmit={submitTeacherAssignments}
                            />
                        ) : (
                            <>
                                <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-start gap-3">
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                                                <UserRoundCheck size={20} />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-slate-800">
                                                    ค้นหาและกรองครูที่จัดสรรแล้ว
                                                </h3>
                                                <p className="mt-0.5 text-xs text-slate-500">
                                                    ตัวกรองมีผลกับรายชื่อครูภายในทุกชุดด้านล่าง
                                                </p>
                                            </div>
                                        </div>

                                        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                                            แสดง {filteredAssignedTeachers.length} คน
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
                                                        setKeyword(
                                                            event.target.value
                                                        )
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

                                <AssignmentBoard
                                    teams={teams}
                                    teachers={filteredAssignedTeachers}
                                    canManage={
                                        selectedCycle.can_manage_assignments
                                    }
                                    hasFilters={hasFilters}
                                    onCreateAssignments={openAssignmentModal}
                                    onMoveAssignment={openMoveModal}
                                    onCancelAssignment={setCancelTarget}
                                />
                            </>
                        )}
                    </>
                )}
            </PageCard>

            <AssignmentFormModal
                isOpen={assignmentModalOpen}
                form={assignmentForm}
                team={selectedTeam}
                teachers={teachers}
                onClose={closeAssignmentModal}
                onSubmit={submitAssignments}
            />

            <MoveAssignmentModal
                isOpen={moveModalOpen}
                form={moveForm}
                assignment={moveTarget}
                teams={teams}
                onClose={closeMoveModal}
                onSubmit={submitMove}
            />

            <ConfirmActionModal
                isOpen={!!cancelTarget}
                title="ยืนยันการยกเลิกการจัดสรร"
                message={`ต้องการนำ “${cancelTarget?.name || ""}” ออกจาก ${cancelTarget?.assignment?.team_name || "ชุดคณะกรรมการ"} หรือไม่?`}
                confirmText="ยกเลิกการจัดสรร"
                confirmColor="red"
                processing={actionProcessing}
                onClose={() =>
                    !actionProcessing && setCancelTarget(null)
                }
                onConfirm={confirmCancelAssignment}
            />
        </div>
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

Assignments.layout = (page) => (
    <AdminLayout title="จัดสรรครูรับการนิเทศ">{page}</AdminLayout>
);
