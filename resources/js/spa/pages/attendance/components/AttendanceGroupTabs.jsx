export default function AttendanceGroupTabs({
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

                    return (
                        <button
                            key={group.id}
                            type="button"
                            onClick={() => onChange(group)}
                            className={[
                                "shrink-0 rounded-xl px-4 py-2 text-sm font-bold transition",
                                active
                                    ? "bg-blue-600 text-white shadow"
                                    : "bg-slate-100 text-slate-700 hover:bg-slate-200",
                            ].join(" ")}
                        >
                            {group.short_name_th || group.name_th}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}