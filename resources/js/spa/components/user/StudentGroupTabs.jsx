export default function StudentGroupTabs({
    groups = [],
    selectedGroupId,
    onSelectGroup,
    loading = false,
}) {
    if (loading) {
        return (
            <div className="text-sm font-semibold text-slate-500">
                กำลังโหลดกลุ่มเรียน...
            </div>
        );
    }

    if (groups.length === 0) {
        return (
            <div className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm font-bold text-slate-500">
                ไม่พบกลุ่มเรียนที่ดูแล
            </div>
        );
    }

    return (
        <div className="flex flex-wrap gap-3">
            {groups.map((group) => {
                const active = selectedGroupId === group.id;

                return (
                    <button
                        key={group.id}
                        type="button"
                        onClick={() => onSelectGroup(group.id)}
                        className={`rounded-2xl px-5 py-3 text-left text-sm font-bold transition ${
                            active
                                ? "bg-blue-600 text-white shadow-lg shadow-blue-900/10"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                    >
                        <div>
                            {group.short_name_th ||
                                group.name_th ||
                                group.group_code}
                        </div>

                        {group.group_code && (
                            <div
                                className={`mt-0.5 text-xs ${
                                    active ? "text-white/80" : "text-slate-400"
                                }`}
                            >
                                {group.group_code}
                            </div>
                        )}
                    </button>
                );
            })}
        </div>
    );
}