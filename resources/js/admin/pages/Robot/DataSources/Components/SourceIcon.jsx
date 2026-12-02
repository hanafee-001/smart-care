import { Database, Building2, BookOpenText, CalendarClock, Flag, CalendarCheck, AlertTriangle } from "lucide-react";
// Match the existing admin and teacher/advisor sidebar visual conventions.
const sourceVisuals = {
    departments: { icon: Building2, color: "text-orange-500", background: "bg-orange-50" },
    programs: { icon: BookOpenText, color: "text-green-500", background: "bg-green-50" },
    subjects: { icon: BookOpenText, color: "text-cyan-500", background: "bg-cyan-50" },
    teacher_schedule: { icon: CalendarClock, color: "text-violet-500", background: "bg-violet-50" },
    assembly: { icon: Flag, color: "text-amber-500", background: "bg-amber-50" },
    attendance: { icon: CalendarCheck, color: "text-orange-500", background: "bg-orange-50" },
    attendance_risk: { icon: AlertTriangle, color: "text-rose-500", background: "bg-rose-50" },
};
export default function SourceIcon({ sourceKey }) {
    const { icon: Icon, color, background } = sourceVisuals[sourceKey] || {
        icon: Database, color: "text-indigo-600", background: "bg-indigo-50",
    };
    return <div className={`rounded-xl p-3 ${background} ${color}`}><Icon size={20} aria-hidden="true" /></div>;
}
