import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    AlertCircle,
    CheckCircle2,
    ClipboardCheck,
    FileClock,
    ListFilter,
    LoaderCircle,
    Search,
    ShieldCheck,
    UserRoundCheck,
    UsersRound,
} from "lucide-react";

import EvaluationAssignmentCard from "./components/EvaluationAssignmentCard";
import EvaluationDetailPanel from "./components/EvaluationDetailPanel";
import TeacherPickerModal from "./components/TeacherPickerModal";
import UnsavedEvaluationModal from "./components/UnsavedEvaluationModal";
import EvaluationSubmitSuccessModal from "./components/EvaluationSubmitSuccessModal";

const TAB_LIST = "list";
const TAB_EVALUATION = "evaluation";

function SummaryCard({ icon: Icon, label, value, tone }) {
    const tones = {
        violet: "bg-violet-100 text-violet-700",
        slate: "bg-slate-100 text-slate-600",
        amber: "bg-amber-100 text-amber-700",
        emerald: "bg-emerald-100 text-emerald-700",
        sky: "bg-sky-100 text-sky-700",
    };

    return (
        <div className="rounded-3xl border border-white/70 bg-white p-4 shadow-lg shadow-violet-950/5">
            <div className="flex items-center gap-3">
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tones[tone] || tones.violet}`}>
                    <Icon size={20} />
                </div>
                <div>
                    <p className="text-xs font-black text-slate-400">{label}</p>
                    <p className="mt-1 text-2xl font-black text-slate-800">{value || 0}</p>
                </div>
            </div>
        </div>
    );
}

function firstError(payload) {
    if (!payload) return null;
    const validation = payload.errors ? Object.values(payload.errors).flat()[0] : null;
    return validation || payload.message || null;
}

export default function EvaluatorAssignmentsPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const initialTab = searchParams.get("tab") === TAB_EVALUATION ? TAB_EVALUATION : TAB_LIST;
    const [activeTab, setActiveTab] = useState(initialTab);
    const [payload, setPayload] = useState({
        summary: {},
        assignments: [],
        selected_assignment: null,
        filters: { statuses: [] },
    });
    const [loading, setLoading] = useState(true);
    const [detailLoading, setDetailLoading] = useState(false);
    const [error, setError] = useState(null);
    const [keyword, setKeyword] = useState("");
    const [status, setStatus] = useState("all");
    const [pickerOpen, setPickerOpen] = useState(false);
    const [evaluationDirty, setEvaluationDirty] = useState(false);
    const [pendingNavigation, setPendingNavigation] = useState(null);
    const [savingBeforeSwitch, setSavingBeforeSwitch] = useState(false);
    const [submitSuccessOpen, setSubmitSuccessOpen] = useState(false);
    const saveDraftRef = useRef(null);

    const selectedId = searchParams.get("assignment_id");

    const loadData = useCallback(async (assignmentId = null, initial = false) => {
        if (initial) setLoading(true);
        else setDetailLoading(true);

        setError(null);

        try {
            const query = assignmentId
                ? `?assignment_id=${encodeURIComponent(assignmentId)}`
                : "";
            const response = await fetch(`/api/teaching-supervision/evaluations${query}`, {
                credentials: "same-origin",
                headers: {
                    Accept: "application/json",
                    "X-Requested-With": "XMLHttpRequest",
                },
            });
            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(firstError(data) || "ไม่สามารถโหลดงานประเมินได้");
            }

            setPayload(data);

            if (!assignmentId && data.selected_assignment?.id) {
                const next = new URLSearchParams(searchParams);
                next.set("assignment_id", String(data.selected_assignment.id));
                next.set("tab", initialTab);
                setSearchParams(next, { replace: true });
            }
        } catch (requestError) {
            setError(requestError.message || "เกิดข้อผิดพลาด");
        } finally {
            setLoading(false);
            setDetailLoading(false);
        }
    }, [initialTab, searchParams, setSearchParams]);

    useEffect(() => {
        loadData(selectedId, true);
        // โหลดครั้งแรกจาก query ปัจจุบันเท่านั้น
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const filteredAssignments = useMemo(() => {
        const normalizedKeyword = keyword.trim().toLocaleLowerCase("th");

        return (payload.assignments || []).filter((assignment) => {
            const matchesStatus = status === "all" || assignment.evaluation?.status === status;
            if (!matchesStatus) return false;
            if (!normalizedKeyword) return true;

            const searchText = [
                assignment.teacher?.name,
                assignment.teacher?.department_name,
                assignment.cycle?.name,
                assignment.team?.name,
                assignment.schedule?.subject_code,
                assignment.schedule?.subject_name,
                assignment.schedule?.group_name,
            ]
                .filter(Boolean)
                .join(" ")
                .toLocaleLowerCase("th");

            return searchText.includes(normalizedKeyword);
        });
    }, [keyword, payload.assignments, status]);

    const selectedIndex = useMemo(
        () => (payload.assignments || []).findIndex(
            (item) => Number(item.id) === Number(payload.selected_assignment?.id)
        ),
        [payload.assignments, payload.selected_assignment?.id]
    );

    const previousAssignment = selectedIndex > 0
        ? payload.assignments[selectedIndex - 1]
        : null;
    const nextAssignment = selectedIndex >= 0 && selectedIndex < payload.assignments.length - 1
        ? payload.assignments[selectedIndex + 1]
        : null;

    const nextPendingAssignment = useMemo(() => {
        const assignments = payload.assignments || [];
        if (!assignments.length) return null;

        const ordered = [
            ...assignments.slice(selectedIndex + 1),
            ...assignments.slice(0, Math.max(0, selectedIndex)),
        ];

        return ordered.find((item) =>
            item.member?.can_evaluate && item.evaluation?.status !== "submitted"
        ) || null;
    }, [payload.assignments, selectedIndex]);

    const updateQuery = useCallback((tab, assignmentId = null) => {
        const next = new URLSearchParams(searchParams);
        next.set("tab", tab);
        if (assignmentId) next.set("assignment_id", String(assignmentId));
        setSearchParams(next);
    }, [searchParams, setSearchParams]);

    const performNavigation = useCallback(async (navigation) => {
        setPendingNavigation(null);
        setEvaluationDirty(false);

        if (navigation.type === "tab") {
            setActiveTab(navigation.tab);
            updateQuery(navigation.tab, payload.selected_assignment?.id);
            return;
        }

        if (navigation.type === "assignment") {
            setActiveTab(TAB_EVALUATION);
            updateQuery(TAB_EVALUATION, navigation.assignmentId);
            await loadData(navigation.assignmentId, false);
        }
    }, [loadData, payload.selected_assignment?.id, updateQuery]);

    const requestNavigation = useCallback((navigation) => {
        if (evaluationDirty && activeTab === TAB_EVALUATION) {
            setPendingNavigation(navigation);
            return;
        }
        performNavigation(navigation);
    }, [activeTab, evaluationDirty, performNavigation]);

    const openEvaluation = (assignmentId) => {
        if (Number(assignmentId) === Number(payload.selected_assignment?.id)) {
            requestNavigation({ type: "tab", tab: TAB_EVALUATION });
            return;
        }
        requestNavigation({ type: "assignment", assignmentId });
    };

    const saveAndContinue = async () => {
        if (!saveDraftRef.current || !pendingNavigation) return;
        setSavingBeforeSwitch(true);
        try {
            const saved = await saveDraftRef.current();
            if (saved) await performNavigation(pendingNavigation);
        } finally {
            setSavingBeforeSwitch(false);
        }
    };

    const handleSubmitted = async () => {
        setEvaluationDirty(false);
        setSubmitSuccessOpen(true);
        await loadData(payload.selected_assignment?.id, false);
    };

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <div className="text-center">
                    <LoaderCircle size={38} className="mx-auto animate-spin text-violet-600" />
                    <p className="mt-3 text-sm font-bold text-slate-500">กำลังโหลดงานประเมิน...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            <section className="overflow-hidden rounded-[2rem] border border-white/50 bg-gradient-to-br from-violet-600 via-fuchsia-500 to-indigo-600 p-5 text-white shadow-2xl shadow-violet-950/15 sm:p-7">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
                            <ClipboardCheck size={28} />
                        </div>
                        <div>
                            <p className="text-xs font-black uppercase tracking-[0.18em] text-white/65">Teaching Supervision</p>
                            <h1 className="mt-1 text-2xl font-black sm:text-3xl">งานประเมินของฉัน</h1>
                            <p className="mt-2 max-w-2xl text-sm font-medium leading-6 text-white/80">
                                เลือกครูจากรายการ แล้วประเมินในพื้นที่เต็มความกว้างของหน้า
                            </p>
                        </div>
                    </div>

                    <Link
                        to="/teaching-supervision"
                        className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-white/15 px-4 text-sm font-black text-white ring-1 ring-white/25 transition hover:bg-white/25"
                    >
                        ข้อมูลรับการนิเทศของฉัน
                    </Link>
                </div>
            </section>

            <section className="rounded-[2rem] border border-white/70 bg-white p-2 shadow-xl shadow-violet-950/5">
                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={() => requestNavigation({ type: "tab", tab: TAB_LIST })}
                        className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-black transition ${
                            activeTab === TAB_LIST
                                ? "bg-violet-600 text-white shadow-lg shadow-violet-200"
                                : "text-slate-500 hover:bg-violet-50 hover:text-violet-700"
                        }`}
                    >
                        <UsersRound size={19} />
                        รายชื่อครู
                        <span className={`rounded-full px-2 py-0.5 text-xs ${activeTab === TAB_LIST ? "bg-white/20" : "bg-slate-100"}`}>
                            {payload.summary?.total || 0}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => requestNavigation({ type: "tab", tab: TAB_EVALUATION })}
                        className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-black transition ${
                            activeTab === TAB_EVALUATION
                                ? "bg-violet-600 text-white shadow-lg shadow-violet-200"
                                : "text-slate-500 hover:bg-violet-50 hover:text-violet-700"
                        }`}
                    >
                        <ClipboardCheck size={19} />
                        ประเมิน
                    </button>
                </div>
            </section>

            {error ? (
                <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
                    <AlertCircle size={20} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                </div>
            ) : null}

            {(payload.assignments || []).length === 0 ? (
                <section className="rounded-[2rem] border border-dashed border-slate-300 bg-white/75 p-10 text-center shadow-sm">
                    <UserRoundCheck size={46} className="mx-auto text-slate-300" />
                    <h2 className="mt-4 text-xl font-black text-slate-700">ยังไม่มีงานประเมินที่เปิดให้เข้าดู</h2>
                    <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-slate-500">
                        รายการจะแสดงเมื่อคุณเป็นสมาชิกชุดคณะกรรมการ ครูส่งข้อมูลแล้ว และรอบนิเทศอยู่ในสถานะเปิดประเมิน
                    </p>
                </section>
            ) : activeTab === TAB_LIST ? (
                <>
                    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                        <SummaryCard icon={ClipboardCheck} label="งานทั้งหมด" value={payload.summary?.total} tone="violet" />
                        <SummaryCard icon={FileClock} label="ยังไม่เริ่ม" value={payload.summary?.pending} tone="slate" />
                        <SummaryCard icon={ListFilter} label="บันทึกร่าง" value={payload.summary?.draft} tone="amber" />
                        <SummaryCard icon={CheckCircle2} label="ส่งผลแล้ว" value={payload.summary?.submitted} tone="emerald" />
                        <SummaryCard icon={ShieldCheck} label="ติดตามข้อมูล" value={payload.summary?.tracking} tone="sky" />
                    </section>

                    <section className="rounded-[2rem] border border-white/70 bg-white p-4 shadow-xl shadow-violet-950/5">
                        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
                            <label className="relative block">
                                <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    value={keyword}
                                    onChange={(event) => setKeyword(event.target.value)}
                                    placeholder="ค้นหาชื่อครู แผนก หรือรายวิชา"
                                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm font-semibold text-slate-700 outline-none transition focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                />
                            </label>
                            <select
                                value={status}
                                onChange={(event) => setStatus(event.target.value)}
                                className="h-12 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-700 outline-none transition focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100"
                            >
                                {(payload.filters?.statuses || []).map((option) => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                            </select>
                        </div>
                    </section>

                    <section className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                        {filteredAssignments.map((assignment) => (
                            <EvaluationAssignmentCard
                                key={assignment.id}
                                assignment={assignment}
                                active={Number(assignment.id) === Number(payload.selected_assignment?.id)}
                                onClick={() => openEvaluation(assignment.id)}
                            />
                        ))}
                        {filteredAssignments.length === 0 ? (
                            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm font-semibold text-slate-500 lg:col-span-2 2xl:col-span-3">
                                ไม่พบรายการที่ตรงกับเงื่อนไขค้นหา
                            </div>
                        ) : null}
                    </section>
                </>
            ) : (
                <section className="space-y-5">
                    <div className="rounded-[2rem] border border-white/70 bg-white p-4 shadow-xl shadow-violet-950/5 sm:p-5">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                            <div className="min-w-0">
                                <p className="text-xs font-black uppercase tracking-wide text-slate-400">ครูที่กำลังประเมิน</p>
                                <button
                                    type="button"
                                    onClick={() => setPickerOpen(true)}
                                    className="mt-2 flex w-full min-w-0 items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-left transition hover:bg-violet-100 lg:min-w-[430px]"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-base font-black text-violet-900">
                                            {payload.selected_assignment?.teacher?.name || "เลือกครูรับการประเมิน"}
                                        </p>
                                        <p className="mt-0.5 truncate text-xs font-semibold text-violet-600">
                                            {[payload.selected_assignment?.schedule?.subject_code, payload.selected_assignment?.schedule?.subject_name]
                                                .filter(Boolean).join(" ") || "กดเพื่อเลือกรายการ"}
                                        </p>
                                    </div>
                                    <span className="shrink-0 text-xs font-black text-violet-700">เปลี่ยนครู</span>
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                                <span className="mr-auto text-sm font-black text-slate-500 lg:mr-2">
                                    {selectedIndex >= 0 ? selectedIndex + 1 : 0} จาก {payload.assignments.length}
                                </span>
                                <button
                                    type="button"
                                    disabled={!previousAssignment}
                                    onClick={() => previousAssignment && requestNavigation({ type: "assignment", assignmentId: previousAssignment.id })}
                                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    ก่อนหน้า
                                </button>
                                <button
                                    type="button"
                                    disabled={!nextAssignment}
                                    onClick={() => nextAssignment && requestNavigation({ type: "assignment", assignmentId: nextAssignment.id })}
                                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-violet-200 bg-violet-50 px-4 text-sm font-black text-violet-700 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    ถัดไป
                                </button>
                                <button
                                    type="button"
                                    onClick={() => requestNavigation({ type: "tab", tab: TAB_LIST })}
                                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-100 px-4 text-sm font-black text-slate-700 transition hover:bg-slate-200"
                                >
                                    กลับไปหน้ารายชื่อ
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="relative min-w-0">
                        {detailLoading ? (
                            <div className="absolute inset-0 z-40 flex items-start justify-center rounded-[2rem] bg-white/75 pt-28 backdrop-blur-sm">
                                <div className="text-center">
                                    <LoaderCircle size={32} className="mx-auto animate-spin text-violet-600" />
                                    <p className="mt-2 text-sm font-bold text-slate-500">กำลังโหลดรายละเอียด...</p>
                                </div>
                            </div>
                        ) : null}

                        <EvaluationDetailPanel
                            assignment={payload.selected_assignment}
                            onRefresh={() => loadData(payload.selected_assignment?.id, false)}
                            onDirtyChange={setEvaluationDirty}
                            onRegisterSaveDraft={(callback) => { saveDraftRef.current = callback; }}
                            onSubmitted={handleSubmitted}
                        />
                    </div>
                </section>
            )}

            <TeacherPickerModal
                open={pickerOpen}
                assignments={payload.assignments || []}
                selectedId={payload.selected_assignment?.id}
                statusOptions={payload.filters?.statuses || []}
                onClose={() => setPickerOpen(false)}
                onSelect={(assignmentId) => {
                    setPickerOpen(false);
                    requestNavigation({ type: "assignment", assignmentId });
                }}
            />

            <UnsavedEvaluationModal
                open={Boolean(pendingNavigation)}
                saving={savingBeforeSwitch}
                onClose={() => !savingBeforeSwitch && setPendingNavigation(null)}
                onDiscard={() => pendingNavigation && performNavigation(pendingNavigation)}
                onSaveAndContinue={saveAndContinue}
            />

            <EvaluationSubmitSuccessModal
                open={submitSuccessOpen}
                hasNext={Boolean(nextPendingAssignment)}
                onClose={() => setSubmitSuccessOpen(false)}
                onBackToList={() => {
                    setSubmitSuccessOpen(false);
                    setActiveTab(TAB_LIST);
                    updateQuery(TAB_LIST, payload.selected_assignment?.id);
                }}
                onNext={() => {
                    if (!nextPendingAssignment) return;
                    setSubmitSuccessOpen(false);
                    performNavigation({ type: "assignment", assignmentId: nextPendingAssignment.id });
                }}
            />
        </div>
    );
}
