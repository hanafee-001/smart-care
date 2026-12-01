import { useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    CheckCircle2,
    ClipboardCheck,
    LoaderCircle,
    Save,
    Send,
} from "lucide-react";

import ConfirmEvaluationSubmitModal from "./ConfirmEvaluationSubmitModal";
import { csrfJsonRequest } from "../helpers/csrfJsonRequest";

function buildInitialForm(evaluationForm) {
    const scores = {};

    (evaluationForm?.sections || []).forEach((section) => {
        (section.items || []).forEach((item) => {
            scores[item.id] = {
                form_item_id: item.id,
                score: item.score ?? null,
                note: item.note ?? "",
            };
        });
    });

    return {
        scores,
        suggestion: evaluationForm?.suggestion || "",
    };
}

function firstValidationMap(payload) {
    return payload?.errors || {};
}

function ScoreButtons({ min, max, value, disabled, onChange }) {
    const values = [];

    for (let score = min; score <= max; score += 1) {
        values.push(score);
    }

    return (
        <div className="grid grid-cols-5 gap-2 sm:flex sm:flex-wrap">
            {values.map((score) => {
                const active = Number(value) === score;

                return (
                    <button
                        key={score}
                        type="button"
                        disabled={disabled}
                        onClick={() => onChange(active ? null : score)}
                        className={`inline-flex h-11 min-w-11 items-center justify-center rounded-xl text-sm font-black ring-1 ring-inset transition ${
                            active
                                ? "bg-violet-600 text-white ring-violet-600 shadow-sm"
                                : "bg-white text-slate-600 ring-slate-200 hover:bg-violet-50 hover:text-violet-700 hover:ring-violet-200"
                        } disabled:cursor-not-allowed disabled:opacity-70`}
                    >
                        {score}
                    </button>
                );
            })}
        </div>
    );
}

export default function EvaluationFormPanel({
    assignment,
    onRefresh,
    onDirtyChange,
    onRegisterSaveDraft,
    onSubmitted,
}) {
    const evaluationForm = assignment?.evaluation_form;
    const access = assignment?.access_state;
    const evaluation = assignment?.evaluation;
    const editable = Boolean(access?.can_evaluate);
    const hasScoringRole = Boolean(assignment?.member?.can_evaluate);

    const [form, setForm] = useState(() => buildInitialForm(evaluationForm));
    const [baseline, setBaseline] = useState(() => buildInitialForm(evaluationForm));
    const [saving, setSaving] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [message, setMessage] = useState(null);
    const [error, setError] = useState(null);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        const nextForm = buildInitialForm(evaluationForm);
        setForm(nextForm);
        setBaseline(nextForm);
        setMessage(null);
        setError(null);
        setErrors({});
        setConfirmOpen(false);
    }, [
        assignment?.id,
        evaluationForm?.evaluation_updated_at,
        evaluation?.status,
    ]);

    const isDirty = useMemo(
        () => JSON.stringify(form) !== JSON.stringify(baseline),
        [baseline, form]
    );

    useEffect(() => {
        onDirtyChange?.(isDirty);
        return () => onDirtyChange?.(false);
    }, [isDirty, onDirtyChange]);

    const scoreMin = Number(evaluationForm?.score_min || 1);
    const scoreMax = Number(evaluationForm?.score_max || 5);

    const calculated = useMemo(() => {
        const items = (evaluationForm?.sections || []).flatMap(
            (section) => section.items || []
        );

        let answered = 0;
        let weightedScore = 0;
        let weightedMax = 0;

        items.forEach((item) => {
            const value = form.scores?.[item.id]?.score;
            const weight = Number(item.weight || 0);

            weightedMax += weight * scoreMax;

            if (value !== null && value !== undefined && value !== "") {
                answered += 1;
                weightedScore += Number(value) * weight;
            }
        });

        return {
            answered,
            total: items.length,
            weightedScore,
            weightedMax,
            percent:
                weightedMax > 0
                    ? (weightedScore / weightedMax) * 100
                    : 0,
        };
    }, [evaluationForm?.sections, form.scores, scoreMax]);

    const setScore = (itemId, score) => {
        setForm((current) => ({
            ...current,
            scores: {
                ...current.scores,
                [itemId]: {
                    ...(current.scores[itemId] || {
                        form_item_id: itemId,
                        note: "",
                    }),
                    score,
                },
            },
        }));
    };

    const setNote = (itemId, note) => {
        setForm((current) => ({
            ...current,
            scores: {
                ...current.scores,
                [itemId]: {
                    ...(current.scores[itemId] || {
                        form_item_id: itemId,
                        score: null,
                    }),
                    note,
                },
            },
        }));
    };

    const requestBody = () => ({
        scores: Object.values(form.scores || {}),
        suggestion: form.suggestion,
    });

    const saveDraft = async ({ silent = false } = {}) => {
        setSaving(true);
        setError(null);
        setErrors({});
        if (!silent) setMessage(null);

        try {
            const payload = await csrfJsonRequest(
                `/api/teaching-supervision/evaluations/assignments/${assignment.id}`,
                {
                    method: "PUT",
                    body: JSON.stringify(requestBody()),
                }
            );

            setBaseline(form);
            onDirtyChange?.(false);

            if (!silent) {
                await onRefresh?.();
                setMessage(payload.message || "บันทึกร่างเรียบร้อยแล้ว");
            }

            return true;
        } catch (requestError) {
            setError(requestError.message || "ไม่สามารถบันทึกร่างได้");
            setErrors(firstValidationMap(requestError.payload));
            return false;
        } finally {
            setSaving(false);
        }
    };

    useEffect(() => {
        onRegisterSaveDraft?.(() => saveDraft({ silent: true }));
        return () => onRegisterSaveDraft?.(null);
    });

    const submitEvaluation = async () => {
        setSubmitting(true);
        setError(null);
        setErrors({});
        setMessage(null);

        try {
            const saved = await saveDraft({ silent: true });

            if (!saved) return;

            const payload = await csrfJsonRequest(
                `/api/teaching-supervision/evaluations/assignments/${assignment.id}/submit`,
                {
                    method: "POST",
                    body: JSON.stringify({}),
                }
            );

            setConfirmOpen(false);
            await onRefresh?.();
            setMessage(payload.message || "ส่งผลประเมินเรียบร้อยแล้ว");
            onDirtyChange?.(false);
            onSubmitted?.();
        } catch (requestError) {
            setError(requestError.message || "ไม่สามารถส่งผลประเมินได้");
            setErrors(firstValidationMap(requestError.payload));
            setConfirmOpen(false);
        } finally {
            setSubmitting(false);
        }
    };

    if (!evaluationForm) return null;

    return (
        <section className="rounded-[2rem] border border-white/70 bg-white p-5 shadow-xl shadow-violet-950/5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                        <ClipboardCheck size={21} />
                    </div>
                    <div>
                        <h3 className="text-lg font-black text-slate-800">
                            แบบประเมินการนิเทศ
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-slate-500">
                            ให้คะแนนแต่ละข้อระหว่าง {scoreMin}–{scoreMax}
                            ตามหลักฐานและคลิปการสอน
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3 text-center sm:min-w-64">
                    <div>
                        <p className="text-xs font-black text-slate-400">
                            ให้คะแนนแล้ว
                        </p>
                        <p className="mt-1 text-lg font-black text-slate-800">
                            {calculated.answered}/{calculated.total}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs font-black text-slate-400">
                            คะแนนคิดเป็น
                        </p>
                        <p className="mt-1 text-lg font-black text-violet-700">
                            {calculated.percent.toFixed(1)}%
                        </p>
                    </div>
                </div>
            </div>

            {!hasScoringRole ? (
                <div className="mt-5 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm font-semibold leading-6 text-sky-800">
                    ตำแหน่งเลขานุการสามารถดูเกณฑ์ประเมินและติดตามความครบถ้วนได้ แต่ไม่สามารถบันทึกคะแนน
                </div>
            ) : null}

            {message ? (
                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
                    <span>{message}</span>
                </div>
            ) : null}

            {error ? (
                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
                    <AlertCircle size={20} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                </div>
            ) : null}

            <div className="mt-6 space-y-5">
                {(evaluationForm.sections || []).map((section, sectionIndex) => (
                    <div
                        key={section.id}
                        className="overflow-hidden rounded-3xl border border-slate-200"
                    >
                        <div className="bg-gradient-to-r from-violet-50 to-indigo-50 px-4 py-4 sm:px-5">
                            <p className="text-xs font-black uppercase tracking-wider text-violet-400">
                                ส่วนที่ {sectionIndex + 1}
                            </p>
                            <h4 className="mt-1 text-base font-black text-violet-900">
                                {section.title}
                            </h4>
                            {section.description ? (
                                <p className="mt-1 text-sm leading-6 text-violet-700/75">
                                    {section.description}
                                </p>
                            ) : null}
                        </div>

                        <div className="divide-y divide-slate-100">
                            {(section.items || []).map((item) => {
                                const itemValue = form.scores?.[item.id] || {};
                                const itemError =
                                    errors?.[`scores.${item.id}`]?.[0] ||
                                    errors?.[`notes.${item.id}`]?.[0];

                                return (
                                    <div
                                        key={item.id}
                                        className="space-y-4 p-4 sm:p-5"
                                    >
                                        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                                            <div className="flex items-start gap-3">
                                                <span className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 px-2 text-xs font-black text-slate-600">
                                                    {item.item_no || "-"}
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm font-bold leading-7 text-slate-700">
                                                        {item.description}
                                                    </p>
                                                    <p className="mt-1 text-xs font-semibold text-slate-400">
                                                        น้ำหนัก {Number(item.weight || 0).toFixed(2)}
                                                    </p>
                                                </div>
                                            </div>

                                            <ScoreButtons
                                                min={scoreMin}
                                                max={scoreMax}
                                                value={itemValue.score}
                                                disabled={!editable || saving || submitting}
                                                onChange={(score) => setScore(item.id, score)}
                                            />
                                        </div>

                                        {item.teacher_evidence_key ? (
                                            <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4">
                                                <p className="text-xs font-black text-indigo-500">
                                                    ข้อมูลที่ครูระบุ · {item.teacher_evidence_label}
                                                </p>
                                                <p className="mt-2 whitespace-pre-wrap text-sm font-semibold leading-7 text-indigo-900">
                                                    {item.teacher_evidence_value || "ครูไม่ได้ระบุข้อมูล"}
                                                </p>
                                            </div>
                                        ) : item.requires_note ? (
                                            <label className="block">
                                                <span className="mb-2 block text-xs font-black text-slate-500">
                                                    {item.note_label || "ข้อความประกอบ"}
                                                    <span className="text-red-500"> *</span>
                                                </span>
                                                <textarea
                                                    value={itemValue.note || ""}
                                                    onChange={(event) => setNote(item.id, event.target.value)}
                                                    disabled={!editable || saving || submitting}
                                                    rows={3}
                                                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold leading-6 text-slate-700 outline-none transition focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:opacity-75"
                                                />
                                            </label>
                                        ) : null}

                                        {itemError ? (
                                            <p className="text-xs font-bold text-red-600">
                                                {itemError}
                                            </p>
                                        ) : null}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            <label className="mt-5 block">
                <span className="mb-2 block text-sm font-black text-slate-700">
                    ข้อเสนอแนะเพิ่มเติม
                </span>
                <textarea
                    value={form.suggestion}
                    onChange={(event) =>
                        setForm((current) => ({
                            ...current,
                            suggestion: event.target.value,
                        }))
                    }
                    disabled={!editable || saving || submitting}
                    rows={5}
                    placeholder="ระบุข้อเสนอแนะเพื่อพัฒนาการจัดการเรียนรู้"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold leading-7 text-slate-700 outline-none transition focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:opacity-75"
                />
            </label>

            {editable ? (
                <div className="sticky bottom-3 z-30 -mx-2 mt-6 rounded-2xl border border-violet-100 bg-white/95 px-4 py-3 shadow-xl shadow-violet-950/10 backdrop-blur sm:mx-0">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs font-semibold leading-5 text-slate-500 sm:text-sm">
                            บันทึกร่างได้แม้ให้คะแนนยังไม่ครบ ส่วนการส่งผลต้องกรอกครบทุกข้อ
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:flex">
                            <button
                                type="button"
                                onClick={() => saveDraft()}
                                disabled={saving || submitting}
                                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 text-sm font-black text-violet-700 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving ? (
                                    <LoaderCircle
                                        size={17}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Save size={17} />
                                )}
                                {saving ? "กำลังบันทึก..." : "บันทึกร่าง"}
                            </button>
                            <button
                                type="button"
                                onClick={() => setConfirmOpen(true)}
                                disabled={saving || submitting}
                                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-black text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Send size={17} />
                                ส่งผลประเมิน
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm font-semibold leading-6 text-slate-600">
                    {access?.message || "แบบประเมินรายการนี้เป็นแบบอ่านอย่างเดียว"}
                </div>
            )}

            <ConfirmEvaluationSubmitModal
                open={confirmOpen}
                submitting={submitting}
                onClose={() => !submitting && setConfirmOpen(false)}
                onConfirm={submitEvaluation}
            />
        </section>
    );
}
