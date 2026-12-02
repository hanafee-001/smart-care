const items = [
    {
        key: "total",
        label: "ทั้งหมด",
    },
    {
        key: "unchecked",
        label: "ยังไม่เช็ค",
    },
    {
        key: "present",
        label: "มา",
    },
    {
        key: "late",
        label: "สาย",
    },
    {
        key: "personal_leave",
        label: "ลากิจ",
    },
    {
        key: "sick_leave",
        label: "ลาป่วย",
    },
    {
        key: "absent",
        label: "ขาด",
    },
    {
        key: "exempted",
        label: "ยกเว้น",
    },
];

export default function MorningAssemblySummaryBar({
    summary,
    total,
    unchecked = 0,
}) {
    const getValue = (key) => {
        if (key === "total") return total;
        if (key === "unchecked") return unchecked;

        return summary?.[key] || 0;
    };

    return (
        <div className="rounded-2xl bg-white p-1 shadow">
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 lg:grid-cols-8">
                {items.map((item) => (
                    <div
                        key={item.key}
                        className={[
                            "rounded-xl px-3 py-3 text-center",
                            item.key === "unchecked" && unchecked > 0
                                ? "bg-amber-50 text-amber-700"
                                : item.key === "exempted" &&
                                  getValue(item.key) > 0
                                ? "bg-violet-50 text-violet-700"
                                : "bg-slate-50 text-slate-700",
                        ].join(" ")}
                    >
                        <div className="text-xl font-bold">
                            {getValue(item.key)}
                        </div>

                        <div className="mt-1 text-xs font-medium">
                            {item.label}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
