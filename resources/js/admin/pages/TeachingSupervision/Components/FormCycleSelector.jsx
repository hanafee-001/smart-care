import { LockKeyhole, UnlockKeyhole } from "lucide-react";
import SearchableSelect from "@/admin/Components/SearchableSelect";

export default function FormCycleSelector({
    cycles,
    selectedCycle,
    onCycleChange,
}) {
    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <SearchableSelect
                label="เลือกรอบนิเทศ"
                value={selectedCycle?.id || ""}
                options={cycles}
                placeholder="-- เลือกรอบนิเทศ --"
                searchPlaceholder="ค้นหารอบนิเทศ..."
                getOptionLabel={(cycle) => cycle.label}
                getOptionValue={(cycle) => cycle.id}
                onChange={onCycleChange}
            />

            {selectedCycle && (
                <div
                    className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
                        selectedCycle.is_form_locked
                            ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                            : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    }`}
                >
                    {selectedCycle.is_form_locked ? (
                        <LockKeyhole size={17} />
                    ) : (
                        <UnlockKeyhole size={17} />
                    )}
                    {selectedCycle.is_form_locked
                        ? "แบบประเมินถูกล็อก"
                        : "แก้ไขแบบประเมินได้"}
                </div>
            )}
        </div>
    );
}
