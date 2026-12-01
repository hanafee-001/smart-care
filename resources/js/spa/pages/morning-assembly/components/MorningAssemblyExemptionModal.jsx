import { useEffect, useState } from "react";
import { ShieldCheck, Trash2, X } from "lucide-react";

const EXEMPT_TYPES = [
    {
        value: "late_card",
        label: "บัตรสาย",
    },
    {
        value: "medical",
        label: "เหตุผลทางสุขภาพ",
    },
    {
        value: "special_permission",
        label: "อนุญาตกรณีพิเศษ",
    },
    {
        value: "other",
        label: "อื่น ๆ",
    },
];

export default function MorningAssemblyExemptionModal({
    isOpen,
    student,
    saving,
    onClose,
    onSave,
    onDelete,
}) {
    const [form, setForm] = useState({
        exempt_type: "other",
        reason: "",
        start_date: "",
        end_date: "",
    });

    useEffect(() => {
        if (!student) return;

        setForm({
            exempt_type: student.exemption?.exempt_type || "other",
            reason: student.exemption?.reason || "",
            start_date: student.exemption?.start_date || "",
            end_date: student.exemption?.end_date || "",
        });
    }, [student]);

    if (!isOpen || !student) return null;

    const hasExemption = Boolean(student.exemption?.id);

    const updateField = (field, value) => {
        setForm((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    return (
        <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/40 px-4">
            <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-100 text-violet-700">
                            <ShieldCheck size={24} />
                        </div>

                        <div>
                            <h2 className="text-lg font-black text-slate-900">
                                ตั้งค่ายกเว้นเข้าแถว
                            </h2>
                            <p className="mt-1 text-sm font-medium text-slate-500">
                                {student.student_code} · {student.full_name}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="space-y-4 px-5 py-5">
                    <div>
                        <label className="text-sm font-bold text-slate-700">
                            ประเภทการยกเว้น
                        </label>
                        <select
                            value={form.exempt_type}
                            onChange={(e) =>
                                updateField("exempt_type", e.target.value)
                            }
                            className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                        >
                            {EXEMPT_TYPES.map((type) => (
                                <option key={type.value} value={type.value}>
                                    {type.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="text-sm font-bold text-slate-700">
                            เหตุผล
                        </label>
                        <textarea
                            value={form.reason}
                            onChange={(e) =>
                                updateField("reason", e.target.value)
                            }
                            rows={3}
                            className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                            placeholder="เช่น ได้รับอนุญาตให้มาสายเนื่องจากเหตุจำเป็นด้านการเดินทาง"
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label className="text-sm font-bold text-slate-700">
                                วันที่เริ่มต้น
                            </label>
                            <input
                                type="date"
                                value={form.start_date}
                                onChange={(e) =>
                                    updateField("start_date", e.target.value)
                                }
                                className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                            />
                        </div>

                        <div>
                            <label className="text-sm font-bold text-slate-700">
                                วันที่สิ้นสุด
                            </label>
                            <input
                                type="date"
                                value={form.end_date}
                                onChange={(e) =>
                                    updateField("end_date", e.target.value)
                                }
                                className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                            />
                        </div>
                    </div>

                    <div className="rounded-2xl bg-blue-50 px-4 py-3 text-xs font-medium text-blue-700">
                        ถ้าไม่ระบุช่วงวันที่ ระบบจะถือว่าใช้ได้ตลอดภาคเรียนปัจจุบัน
                    </div>
                </div>

                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-between">
                    <div>
                        {hasExemption && (
                            <button
                                type="button"
                                onClick={onDelete}
                                disabled={saving}
                                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-red-50 px-4 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <Trash2 size={16} />
                                ยกเลิกการยกเว้น
                            </button>
                        )}
                    </div>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                            className="rounded-2xl bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            ปิด
                        </button>

                        <button
                            type="button"
                            onClick={() => onSave(form)}
                            disabled={saving}
                            className="rounded-2xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                            บันทึก
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
