import { BookOpenCheck, CheckCircle2, UsersRound } from "lucide-react";

/**
 * ตัวเลือกโหมดลงทะเบียนหลักของครู (User SPA)
 * แยกเฉพาะ UI ออกจาก logic และ API เดิมใน Index.jsx
 */
const MODES = [
    {
        key: "advisor",
        title: "กลุ่มที่ปรึกษา",
        description: "ลงทะเบียนนักเรียนในกลุ่มที่รับผิดชอบ",
        icon: UsersRound,
        activeClasses:
            "border-blue-700 bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-900/20 ring-2 ring-blue-200",
        inactiveClasses:
            "border-blue-100 bg-blue-50/80 text-slate-800 hover:border-blue-300 hover:bg-blue-100",
        inactiveIconClasses: "bg-white text-blue-700",
    },
    {
        key: "teaching",
        title: "รายวิชาที่ฉันสอน",
        description: "ลงทะเบียนนักเรียนในรายวิชาที่ตนเองสอน",
        icon: BookOpenCheck,
        activeClasses:
            "border-violet-700 bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-lg shadow-violet-900/20 ring-2 ring-violet-200",
        inactiveClasses:
            "border-violet-100 bg-violet-50/80 text-slate-800 hover:border-violet-300 hover:bg-violet-100",
        inactiveIconClasses: "bg-white text-violet-700",
    },
];

export default function EnrollmentModeTabs({ mode = "advisor", onChange }) {
    return (
        <div
            role="group"
            aria-label="เลือกรูปแบบการลงทะเบียน"
            className="grid w-full grid-cols-2 gap-2.5 sm:gap-4"
        >
            {MODES.map((item) => {
                const active = mode === item.key;
                const Icon = item.icon;


            return (
                <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange?.(item.key)}
                    className={`flex min-w-0 min-h-[116px] items-center gap-3
                        rounded-2xl border-2 px-4 py-4 text-left
                        transition-all duration-200
                        focus-visible:outline-none focus-visible:ring-4
                        focus-visible:ring-offset-2 active:scale-[0.99]
                        sm:min-h-[124px] sm:gap-4 sm:px-5
                        ${active ? item.activeClasses : item.inactiveClasses}`}
                >
                    {/* ไอคอนใหญ่ด้านซ้าย ครอบคลุม 2 บรรทัด */}
                    <span
                        className={`flex h-[68px] w-[68px] shrink-0
                            items-center justify-center rounded-2xl
                            sm:h-[76px] sm:w-[76px]
                            ${
                                active
                                    ? "bg-white/20 text-white"
                                    : item.inactiveIconClasses
                            }`}
                    >
                        <Icon
                            size={36}
                            strokeWidth={2}
                            aria-hidden="true"
                            className="sm:h-10 sm:w-10"
                        />
                    </span>

                    {/* ข้อความและสถานะด้านขวา */}
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">

                        {/* หัวข้อและสถานะอยู่แถวเดียวกัน */}
                        <span className="flex min-w-0 items-center justify-between gap-2">

                            <span className="min-w-0 text-sm font-extrabold leading-snug sm:text-lg">
                                {item.title}
                            </span>

                            <span
                                className={`inline-flex shrink-0 items-center
                                    gap-1 rounded-full px-2 py-1
                                    text-[10px] font-bold whitespace-nowrap
                                    sm:px-2.5 sm:text-[11px]
                                    ${
                                        active
                                            ? "bg-white/20 text-white"
                                            : "bg-white/75 text-slate-500"
                                    }`}
                            >
                                {active ? (
                                    <>
                                        <CheckCircle2
                                            size={13}
                                            aria-hidden="true"
                                        />
                                        กำลังใช้งาน
                                    </>
                                ) : (
                                    "คลิกเพื่อเลือก"
                                )}
                            </span>
                        </span>

                        {/* คำอธิบาย */}
                        <span
                            className={`block text-[11px] font-medium
                                leading-5 sm:text-sm
                                ${
                                    active
                                        ? "text-white/85"
                                        : "text-slate-600"
                                }`}
                        >
                            {item.description}
                        </span>
                    </span>
                </button>
            );

            })}
        </div>
    );
}
