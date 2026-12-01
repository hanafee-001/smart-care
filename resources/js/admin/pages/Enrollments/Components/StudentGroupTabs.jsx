export default function StudentGroupTabs({
    groups,
    activeGroup,
    onActiveGroupChange,
}) {
    if (!groups.length) {
        return (
            <div className="border-b px-4 py-4 text-sm text-slate-500">
                ยังไม่มีกลุ่มเรียนในตารางสอนนี้
            </div>
        );
    }

    return (
        <div className="border-b px-4 pt-4">
            <div
                className="
                    -mx-1 overflow-x-auto px-1 pb-1
                    [scrollbar-width:none]
                    [&::-webkit-scrollbar]:hidden
                "
            >
                <div className="flex w-max gap-2">
                    {groups.map((group) => {
                        const active =
                            String(activeGroup?.id) === String(group.id);

                        return (
                            <button
                                key={group.id}
                                type="button"
                                onClick={() => onActiveGroupChange(group.id)}
                                className={`
                                    shrink-0 rounded-t-xl px-4 py-2
                                    text-sm font-semibold transition
                                    ${
                                        active
                                            ? "bg-blue-600 text-white"
                                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                    }
                                `}
                            >
                                {group.short_name_th || group.name_th}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}