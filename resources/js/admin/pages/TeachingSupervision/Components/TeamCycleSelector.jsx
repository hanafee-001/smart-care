import SearchableSelect from "@/admin/Components/SearchableSelect";

export default function TeamCycleSelector({
    cycles = [],
    selectedCycle,
    onCycleChange,
}) {
    return (
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <SearchableSelect
                label="รอบนิเทศ"
                value={selectedCycle?.id || ""}
                onChange={onCycleChange}
                options={cycles}
                placeholder="-- เลือกรอบนิเทศ --"
                searchPlaceholder="ค้นหาชื่อรอบหรือภาคเรียน..."
                getOptionLabel={(item) => item.label}
                getOptionValue={(item) => item.id}
            />

            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600">
                {selectedCycle
                    ? `${selectedCycle.teams.length} ชุด · ${selectedCycle.status_label}`
                    : "ยังไม่ได้เลือกรอบ"}
            </div>
        </div>
    );
}
