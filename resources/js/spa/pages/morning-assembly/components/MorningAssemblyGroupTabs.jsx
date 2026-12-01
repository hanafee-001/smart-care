export default function MorningAssemblyGroupTabs({
    groups = [],
    selectedGroup,
    onChange,
}) {
    if (!groups.length) return null;

    return (
        <div className="overflow-x-auto rounded-2xl bg-white p-2 shadow">
            <div className="flex gap-2">
                {groups.map((group) => {
                    const active =
                        Number(selectedGroup?.id) === Number(group.id);

                    const setting = group.morning_assembly_setting;
                    const isRequired = setting?.is_required ?? true;
                    const groupLabel = group.short_name_th || group.name_th;

                    return (
                        <button
                            key={group.id}
                            type="button"
                            onClick={() => onChange(group)}
                            className={[
                                "shrink-0 rounded-xl px-4 py-2 text-sm font-bold transition",
                                active
                                    ? "bg-blue-600 text-white shadow"
                                    : isRequired
                                    ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                    : "bg-amber-50 text-amber-800 hover:bg-amber-100",
                            ].join(" ")}
                        >
                            <span>{groupLabel}</span>

                            {!isRequired && (
                                <span
                                    className={[
                                        "ml-2 rounded-full px-2 py-0.5 text-[11px] font-black",
                                        active
                                            ? "bg-white/20 text-white"
                                            : "bg-amber-100 text-amber-700",
                                    ].join(" ")}
                                >
                                    ไม่ต้องเข้าแถว
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}