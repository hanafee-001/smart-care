import { useEffect, useState } from "react";
import { Settings, X } from "lucide-react";

const groupExemptTypes = [
    {
        value: "professional_training",
        label: "ฝึกประสบการณ์วิชาชีพ",
    },
    {
        value: "long_activity",
        label: "กิจกรรมระยะยาว",
    },
    {
        value: "other",
        label: "อื่น ๆ",
    },
];

export default function MorningAssemblyGroupSettingModal({
    isOpen,
    group,
    setting,
    saving,
    onClose,
    onSave,
}) {
    const [form, setForm] = useState({
        is_required: true,
        exempt_type: "professional_training",
        note: "",
    });

    useEffect(() => {
        if (!isOpen) return;

        const isRequired = setting?.is_required ?? true;

        setForm({
            is_required: isRequired,
            exempt_type:
                setting?.exempt_type || "professional_training",
            note: setting?.note || "",
        });
    }, [isOpen, setting]);

    if (!isOpen || !group) return null;

    const updateField = (field, value) => {
        setForm((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleSave = () => {
        onSave({
            is_required: form.is_required,
            exempt_type: form.is_required ? null : form.exempt_type,
            note: form.is_required ? null : form.note || null,
        });
    };

    return (
        <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/40 px-4">
            <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                            <Settings size={24} />
                        </div>

                        <div>
                            <h2 className="text-lg font-black text-slate-900">
                                ตั้งค่ากลุ่ม ในการเข้าแถวหน้าเสาธง
                            </h2>
                            <p className="mt-1 text-sm font-medium text-slate-500">
                                {group.short_name_th || group.name_th || "กลุ่มเรียน"}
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
                            สถานะการเข้าแถวของกลุ่มนี้
                        </label>

                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                            <button
                                type="button"
                                onClick={() => updateField("is_required", true)}
                                className={`rounded-2xl border px-4 py-3 text-sm font-black transition ${
                                    form.is_required
                                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                                        : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                                }`}
                            >
                                ต้องเข้าแถว
                            </button>

                            <button
                                type="button"
                                onClick={() => updateField("is_required", false)}
                                className={`rounded-2xl border px-4 py-3 text-sm font-black transition ${
                                    !form.is_required
                                        ? "border-amber-500 bg-amber-50 text-amber-700"
                                        : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                                }`}
                            >
                                ไม่ต้องเข้าแถว
                            </button>
                        </div>
                    </div>

                    {!form.is_required && (
                        <>
                            <div>
                                <label className="text-sm font-bold text-slate-700">
                                    ประเภทการยกเว้นทั้งกลุ่ม
                                </label>

                                <select
                                    value={form.exempt_type}
                                    onChange={(e) =>
                                        updateField("exempt_type", e.target.value)
                                    }
                                    className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                                >
                                    {groupExemptTypes.map((type) => (
                                        <option key={type.value} value={type.value}>
                                            {type.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-bold text-slate-700">
                                    บันทึกเพิ่มเติม
                                </label>

                                <textarea
                                    value={form.note}
                                    onChange={(e) =>
                                        updateField("note", e.target.value)
                                    }
                                    rows={3}
                                    className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                                    placeholder="เช่น นักเรียนกลุ่มนี้ออกฝึกประสบการณ์วิชาชีพตลอดภาคเรียนนี้"
                                />
                            </div>
                        </>
                    )}

                    <div className="rounded-2xl bg-blue-50 px-4 py-3 text-xs font-medium text-blue-700">
                        การตั้งค่านี้มีผลกับทั้งกลุ่มในภาคเรียนปัจจุบัน เช่น ฝึกประสบการณ์วิชาชีพ กิจกรรมระยะยาว หรือกรณีอื่น ๆ ที่กลุ่มนี้ไม่ต้องเข้าแถวหน้าเสาธง
                    </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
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
                        onClick={handleSave}
                        disabled={saving}
                        className="rounded-2xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                        บันทึก
                    </button>
                </div>
            </div>
        </div>
    );
}