import LoadingState from "../../../components/user/LoadingState";
import EmptyState from "../../../components/user/EmptyState";

export default function StudentGroupTabs({
    groups = [],
    selectedGroupId,
    onSelectGroup,
    loading = false,
}) {
    if (loading) {
        return <LoadingState rows={2} />;
    }

    if (groups.length === 0) {
        return (
            <EmptyState
                title="ไม่พบกลุ่มเรียน"
                description="ยังไม่มีข้อมูลกลุ่มเรียนที่คุณครูเป็นที่ปรึกษา"
            />
        );
    }

    return (
        <div className="flex gap-3 overflow-x-auto pb-1">
            {groups.map((group) => {
                const active =
                    String(group.id) === String(selectedGroupId);

                return (
                    <button
                        key={group.id}
                        type="button"
                        onClick={() => onSelectGroup(group.id)}
                        className={[
                            "min-w-max rounded-[1.5rem] border px-4 py-3 text-left transition",
                            active
                                ? "border-violet-500 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-900/20"
                                : "border-violet-100 bg-white text-slate-700 hover:border-violet-200 hover:bg-violet-50",
                        ].join(" ")}
                    >
                        <div className="text-sm font-black">
                            {group.short_name_th ||
                                group.name_th ||
                                "-"}
                        </div>

                        <div
                            className={[
                                "mt-1 text-xs font-medium",
                                active
                                    ? "text-violet-100"
                                    : "text-slate-400",
                            ].join(" ")}
                        >
                            {group.group_code || "-"}
                        </div>
                    </button>
                );
            })}
        </div>
    );
}