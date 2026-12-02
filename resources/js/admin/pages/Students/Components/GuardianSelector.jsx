import { Plus, Trash2 } from "lucide-react";
import SelectField from "./SelectField";
import InputField from "./InputField";

const relationships = [
    "บิดา",
    "มารดา",
    "ปู่",
    "ย่า",
    "ตา",
    "ยาย",
    "ลุง",
    "ป้า",
    "น้า",
    "อา",
    "ญาติ",
    "ผู้ดูแล",
    "อื่น ๆ",
];

export default function GuardianSelector({
    guardians = [],
    namePrefixes = [],
    data,
    setData,
    errors,
}) {
    const addExistingGuardian = () => {
        setData("guardians", [
            ...(data.guardians || []),
            {
                guardian_id: "",
                relationship: "",
                is_primary: false,
                can_receive_notification: true,
            },
        ]);
    };

    const addNewGuardian = () => {
        setData("new_guardians", [
            ...(data.new_guardians || []),
            {
                name_prefix_id: "",
                custom_prefix: "",
                citizen_id: "",
                first_name: "",
                last_name: "",
                phone: "",
                email: "",
                occupation: "",
                address: "",
                relationship: "",
                is_primary: false,
                can_receive_notification: true,
            },
        ]);
    };

    const updateExisting = (index, field, value) => {
        const items = [...(data.guardians || [])];
        items[index] = { ...items[index], [field]: value };
        setData("guardians", items);
    };

    const updateNew = (index, field, value) => {
        const items = [...(data.new_guardians || [])];
        items[index] = { ...items[index], [field]: value };
        setData("new_guardians", items);
    };

    const removeExisting = (index) => {
        setData(
            "guardians",
            data.guardians.filter((_, i) => i !== index)
        );
    };

    const removeNew = (index) => {
        setData(
            "new_guardians",
            data.new_guardians.filter((_, i) => i !== index)
        );
    };

    return (
        <div className="rounded-2xl border border-slate-200 p-4">
            <div className="mb-3 flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                        ข้อมูลผู้ปกครอง
                    </h3>
                    <p className="text-xs text-slate-500">
                        เลือกผู้ปกครองเดิม หรือเพิ่มผู้ปกครองใหม่
                    </p>
                </div>

                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={addExistingGuardian}
                        className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                    >
                        <Plus size={14} className="inline" /> เลือกผู้ปกครอง
                    </button>

                    <button
                        type="button"
                        onClick={addNewGuardian}
                        className="rounded-xl bg-green-50 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-100"
                    >
                        <Plus size={14} className="inline" /> เพิ่มใหม่
                    </button>
                </div>
            </div>

            <div className="space-y-3">
                {(data.guardians || []).map((item, index) => (
                    <div key={index} className="rounded-xl border p-3">
                        <div className="grid gap-3 md:grid-cols-2">
                            <SelectField
                                label="ผู้ปกครอง"
                                value={item.guardian_id}
                                onChange={(e) =>
                                    updateExisting(index, "guardian_id", e.target.value)
                                }
                                error={errors?.[`guardians.${index}.guardian_id`]}
                            >
                                <option value="">-- เลือกผู้ปกครอง --</option>
                                {guardians.map((guardian) => (
                                    <option key={guardian.id} value={guardian.id}>
                                        {guardian.full_name} ({guardian.phone || "-"})
                                    </option>
                                ))}
                            </SelectField>

                            <SelectField
                                label="ความสัมพันธ์"
                                value={item.relationship}
                                onChange={(e) =>
                                    updateExisting(index, "relationship", e.target.value)
                                }
                            >
                                <option value="">-- เลือกความสัมพันธ์ --</option>
                                {relationships.map((r) => (
                                    <option key={r} value={r}>{r}</option>
                                ))}
                            </SelectField>
                        </div>

                        <GuardianFlags
                            item={item}
                            onChange={(field, value) =>
                                updateExisting(index, field, value)
                            }
                            onRemove={() => removeExisting(index)}
                        />
                    </div>
                ))}

                {(data.new_guardians || []).map((item, index) => {
                    const selectedPrefix = namePrefixes.find(
                        (p) => String(p.id) === String(item.name_prefix_id)
                    );

                    return (
                        <div key={index} className="rounded-xl border border-green-200 bg-green-50/40 p-3">
                            <div className="grid gap-3 md:grid-cols-2">
                                <SelectField
                                    label="คำนำหน้า"
                                    value={item.name_prefix_id}
                                    onChange={(e) =>
                                        updateNew(index, "name_prefix_id", e.target.value)
                                    }
                                >
                                    <option value="">-- เลือกคำนำหน้า --</option>
                                    {namePrefixes.map((prefix) => (
                                        <option key={prefix.id} value={prefix.id}>
                                            {prefix.short_name_th || prefix.name_th}
                                        </option>
                                    ))}
                                </SelectField>

                                {selectedPrefix?.name_th === "อื่น ๆ" && (
                                    <InputField
                                        label="ระบุคำนำหน้า"
                                        value={item.custom_prefix}
                                        onChange={(e) =>
                                            updateNew(index, "custom_prefix", e.target.value)
                                        }
                                    />
                                )}

                                <InputField
                                    label="เลขบัตรประชาชน"
                                    value={item.citizen_id}
                                    onChange={(e) =>
                                        updateNew(index, "citizen_id", e.target.value)
                                    }
                                />

                                <InputField
                                    label="ชื่อ"
                                    value={item.first_name}
                                    onChange={(e) =>
                                        updateNew(index, "first_name", e.target.value)
                                    }
                                    required
                                />

                                <InputField
                                    label="นามสกุล"
                                    value={item.last_name}
                                    onChange={(e) =>
                                        updateNew(index, "last_name", e.target.value)
                                    }
                                    required
                                />

                                <InputField
                                    label="เบอร์โทร"
                                    value={item.phone}
                                    onChange={(e) =>
                                        updateNew(index, "phone", e.target.value)
                                    }
                                />

                                <SelectField
                                    label="ความสัมพันธ์"
                                    value={item.relationship}
                                    onChange={(e) =>
                                        updateNew(index, "relationship", e.target.value)
                                    }
                                >
                                    <option value="">-- เลือกความสัมพันธ์ --</option>
                                    {relationships.map((r) => (
                                        <option key={r} value={r}>{r}</option>
                                    ))}
                                </SelectField>
                            </div>

                            <GuardianFlags
                                item={item}
                                onChange={(field, value) =>
                                    updateNew(index, field, value)
                                }
                                onRemove={() => removeNew(index)}
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function GuardianFlags({ item, onChange, onRemove }) {
    return (
        <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-2 md:flex-row md:gap-4">
                <label className="inline-flex items-center gap-2 text-sm text-slate-600">
                    <input
                        type="checkbox"
                        checked={!!item.is_primary}
                        onChange={(e) => onChange("is_primary", e.target.checked)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    ผู้ปกครองหลัก
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-slate-600">
                    <input
                        type="checkbox"
                        checked={!!item.can_receive_notification}
                        onChange={(e) =>
                            onChange("can_receive_notification", e.target.checked)
                        }
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    รับการแจ้งเตือน
                </label>
            </div>

            <button
                type="button"
                onClick={onRemove}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
            >
                <Trash2 size={14} />
                ลบรายการ
            </button>
        </div>
    );
}