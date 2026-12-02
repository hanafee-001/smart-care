import { useMemo, useState } from "react";
import { Search, UserRound, X } from "lucide-react";
import EvaluationStatusBadge from "./EvaluationStatusBadge";

export default function TeacherPickerModal({
    open,
    assignments = [],
    selectedId,
    statusOptions = [],
    onClose,
    onSelect,
}) {
    const [keyword, setKeyword] = useState("");
    const [status, setStatus] = useState("all");

    const filtered = useMemo(() => {
        const q = keyword.trim().toLocaleLowerCase("th");
        return assignments.filter((item) => {
            if (status !== "all" && item.evaluation?.status !== status) return false;
            if (!q) return true;
            return [
                item.teacher?.name,
                item.teacher?.department_name,
                item.schedule?.subject_code,
                item.schedule?.subject_name,
                item.schedule?.group_name,
            ].filter(Boolean).join(" ").toLocaleLowerCase("th").includes(q);
        });
    }, [assignments, keyword, status]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-5">
            <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[2rem] bg-white shadow-2xl sm:rounded-[2rem]">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div>
                        <h3 className="text-lg font-black text-slate-800">เลือกครูรับการประเมิน</h3>
                        <p className="mt-1 text-xs font-semibold text-slate-500">ค้นหาและเลือกงานที่ต้องการประเมินต่อ</p>
                    </div>
                    <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 hover:bg-slate-200">
                        <X size={20} />
                    </button>
                </div>

                <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-[minmax(0,1fr)_190px] sm:px-6">
                    <label className="relative block">
                        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            autoFocus
                            value={keyword}
                            onChange={(event) => setKeyword(event.target.value)}
                            placeholder="ค้นหาชื่อครู แผนก หรือรายวิชา"
                            className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm font-semibold outline-none focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100"
                        />
                    </label>
                    <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-12 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold outline-none focus:border-violet-300 focus:ring-4 focus:ring-violet-100">
                        {statusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto p-4 sm:px-6 sm:pb-6">
                    {filtered.map((item) => {
                        const active = Number(item.id) === Number(selectedId);
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => onSelect(item.id)}
                                className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition ${active ? "border-violet-300 bg-violet-50" : "border-slate-200 hover:border-violet-200 hover:bg-violet-50/50"}`}
                            >
                                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${active ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-500"}`}>
                                    <UserRound size={20} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-black text-slate-800">{item.teacher?.name}</p>
                                            <p className="mt-0.5 truncate text-xs font-semibold text-slate-500">{item.teacher?.department_name || "ไม่ระบุแผนก"}</p>
                                        </div>
                                        <EvaluationStatusBadge status={item.evaluation?.status} label={item.evaluation?.status_label} />
                                    </div>
                                    <p className="mt-2 truncate text-xs font-bold text-violet-700">
                                        {[item.schedule?.subject_code, item.schedule?.subject_name].filter(Boolean).join(" ") || "ไม่ระบุรายวิชา"}
                                    </p>
                                </div>
                            </button>
                        );
                    })}
                    {filtered.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm font-semibold text-slate-500">ไม่พบรายชื่อที่ตรงกับเงื่อนไข</div> : null}
                </div>
            </div>
        </div>
    );
}
