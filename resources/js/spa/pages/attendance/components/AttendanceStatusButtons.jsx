const statuses = [
    {
        value: "present",
        label: "มา",
        activeClass: "bg-green-600 text-white shadow-sm",
        inactiveClass:
            "bg-slate-100 text-green-700 hover:bg-green-50",
    },
    {
        value: "late",
        label: "สาย",
        activeClass: "bg-yellow-400 text-yellow-800 shadow-sm",
        inactiveClass:
            "bg-slate-100 text-yellow-500 hover:bg-yellow-50",
    },
    {
        value: "personal_leave",
        label: "ลากิจ",
        activeClass: "bg-blue-500 text-white shadow-sm",
        inactiveClass:
            "bg-slate-100 text-blue-700 hover:bg-blue-50",
    },
    {
        value: "sick_leave",
        label: "ลาป่วย",
        activeClass: "bg-cyan-500 text-white shadow-sm",
        inactiveClass:
            "bg-slate-100 text-cyan-700 hover:bg-cyan-50",
    },
    {
        value: "absent",
        label: "ขาด",
        activeClass: "bg-red-500 text-white shadow-sm",
        inactiveClass:
            "bg-slate-100 text-red-700 hover:bg-red-50",
    },
];

export default function AttendanceStatusButtons({ value, disabled, onChange }) {
    return (
        // <div className="grid grid-cols-5 gap-1 sm:flex sm:shrink-0 sm:gap-1">
        <div className="grid grid-cols-5 gap-1 lg:flex lg:justify-end">
            {statuses.map((status) => {
                const active = value === status.value;

                return (
                    <button
                        key={status.value}
                        type="button"
                        disabled={disabled}
                        onClick={() => onChange(status.value)}
                        className={[
                            "h-9 w-full rounded-lg px-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60",
                            active
                                ? status.activeClass
                                : status.inactiveClass,
                        ].join(" ")}
                    >
                        {status.label}
                    </button>
                );
            })}
        </div>
    );
}