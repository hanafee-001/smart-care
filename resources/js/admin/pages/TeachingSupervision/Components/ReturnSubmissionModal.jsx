import { useEffect } from "react";
import { useForm } from "@inertiajs/react";
import { AlertTriangle, RotateCcw } from "lucide-react";

import AdminFormModal from "@/admin/Components/AdminFormModal";

export default function ReturnSubmissionModal({
    isOpen,
    target,
    onClose,
}) {
    const form = useForm({
        returned_reason: "",
    });

    useEffect(() => {
        if (!isOpen) return;

        form.reset();
        form.clearErrors();
    }, [isOpen, target?.submission_id]);

    if (!isOpen || !target) return null;

    const closeModal = () => {
        if (form.processing) return;

        form.reset();
        form.clearErrors();
        onClose?.();
    };

    const submit = (event) => {
        event.preventDefault();

        form.post(
            `/admin/teaching-supervision/tracking/submissions/${target.submission_id}/return`,
            {
                preserveScroll: true,
                onSuccess: () => {
                    form.reset();
                    form.clearErrors();
                    onClose?.();
                },
            }
        );
    };

    const generalError = form.errors?.submission;

    return (
        <AdminFormModal
            isOpen={isOpen}
            title="ส่งข้อมูลกลับให้ครูแก้ไข"
            subtitle={`${target.teacher_name} · ${target.team_name}`}
            onClose={closeModal}
            maxWidth="max-w-xl"
            footer={
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={closeModal}
                        disabled={form.processing}
                        className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        ยกเลิก
                    </button>

                    <button
                        type="button"
                        onClick={submit}
                        disabled={form.processing}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <RotateCcw size={17} />
                        {form.processing
                            ? "กำลังส่งกลับ..."
                            : "ยืนยันส่งกลับแก้ไข"}
                    </button>
                </div>
            }
        >
            <form onSubmit={submit} className="space-y-4">
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
                    <div className="flex items-start gap-2">
                        <AlertTriangle
                            size={19}
                            className="mt-0.5 shrink-0"
                        />
                        <p>
                            ครูจะสามารถเปิดแบบฟอร์ม แก้ไขข้อมูลและไฟล์
                            แล้วส่งข้อมูลใหม่ได้อีกครั้ง
                        </p>
                    </div>
                </div>

                <div>
                    <label
                        htmlFor="returned_reason"
                        className="mb-2 block text-sm font-bold text-slate-700"
                    >
                        เหตุผลที่ส่งกลับ <span className="text-red-500">*</span>
                    </label>

                    <textarea
                        id="returned_reason"
                        value={form.data.returned_reason}
                        onChange={(event) =>
                            form.setData("returned_reason", event.target.value)
                        }
                        rows={5}
                        maxLength={1000}
                        autoFocus
                        placeholder="เช่น กรุณาแก้ไขชื่อหน่วยการเรียนรู้ให้ตรงกับแผนการสอน"
                        className={`w-full resize-y rounded-2xl border px-4 py-3 text-sm leading-6 text-slate-700 outline-none transition focus:ring-4 ${
                            form.errors.returned_reason
                                ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                                : "border-slate-300 focus:border-violet-400 focus:ring-violet-100"
                        }`}
                    />

                    <div className="mt-1.5 flex items-start justify-between gap-3">
                        <div className="text-xs text-red-600">
                            {form.errors.returned_reason || generalError || ""}
                        </div>
                        <div className="shrink-0 text-xs text-slate-400">
                            {form.data.returned_reason.length}/1,000
                        </div>
                    </div>
                </div>
            </form>
        </AdminFormModal>
    );
}
