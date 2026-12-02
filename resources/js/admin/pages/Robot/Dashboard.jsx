import AdminLayout from "../../layouts/AdminLayout";
import { Bot, Building2, BookOpenText, ClipboardList, ClipboardCheck, Globe, Layers, CircleEllipsis } from "lucide-react";

const groups = [
    { key: "public_data", label: "ข้อมูลสำเนาเดิม", icon: Building2, tone: "bg-blue-50 text-blue-600" },
    { key: "knowledge", label: "คลังองค์ความรู้", icon: BookOpenText, tone: "bg-indigo-50 text-indigo-600" },
];

const statuses = [
    { key: "draft", label: "ฉบับร่าง", icon: ClipboardList, tone: "bg-slate-100 text-slate-600", bar: "bg-slate-400" },
    { key: "reviewed", label: "ตรวจสอบแล้ว", icon: ClipboardCheck, tone: "bg-teal-50 text-teal-700", bar: "bg-teal-500" },
    { key: "published", label: "สถานะเผยแพร่", icon: Globe, tone: "bg-emerald-50 text-emerald-700", bar: "bg-emerald-500" },
    { key: "other", label: "สถานะอื่น", icon: CircleEllipsis, tone: "bg-slate-100 text-slate-500", bar: "bg-slate-300" },
];

const number = new Intl.NumberFormat("th-TH");

function SummaryCard({ label, value, icon: Icon, tone }) {
    return (
        <div className="min-w-0 rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
                <div className={`rounded-xl p-3 ${tone}`}><Icon size={24} aria-hidden="true" /></div>
                <span className="text-3xl font-bold tabular-nums text-slate-800">{number.format(value)}</span>
            </div>
            <p className="mt-4 text-sm font-medium text-slate-600">{label}</p>
        </div>
    );
}

function StatusPanel({ group, data }) {
    const Icon = group.icon;
    return (
        <section className="min-w-0 rounded-2xl bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-3 text-lg font-semibold text-slate-800">
                    <span className={`rounded-lg p-2 ${group.tone}`}><Icon size={22} aria-hidden="true" /></span>
                    {group.label}
                </h2>
                <span className="text-sm text-slate-500">ทั้งหมด <strong className="text-slate-800">{number.format(data.total)}</strong> รายการ</span>
            </div>
            <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                {data.total > 0 && statuses.map(s => (
                    <div key={s.key} className={s.bar} style={{ width: `${100 * data[s.key] / data.total}%` }} />
                ))}
            </div>
            <div className="mt-4 divide-y divide-slate-100">
                {statuses.map(({ key, label, icon: StatusIcon, tone }) => (
                    <div key={key} className="flex items-center gap-3 py-3">
                        <span className={`rounded-lg p-2 ${tone}`}><StatusIcon size={18} aria-hidden="true" /></span>
                        <span className="min-w-0 flex-1 text-sm text-slate-700">{label}</span>
                        <span className="font-semibold tabular-nums text-slate-800">{number.format(data[key])}</span>
                    </div>
                ))}
            </div>
        </section>
    );
}

export default function Dashboard({ counts, sourceApprovals = {} }) {
    const { public_data: publicData, knowledge } = counts;
    const summary = [
        { label: "ข้อมูลสำเนาเดิม", value: publicData.total, icon: Building2, tone: "bg-blue-50 text-blue-600" },
        { label: "คลังองค์ความรู้", value: knowledge.total, icon: BookOpenText, tone: "bg-indigo-50 text-indigo-600" },
        { label: "ตรวจสอบแล้ว", value: publicData.reviewed + knowledge.reviewed, icon: ClipboardCheck, tone: "bg-teal-50 text-teal-700" },
        { label: "สถานะเผยแพร่", value: publicData.published + knowledge.published, icon: Globe, tone: "bg-emerald-50 text-emerald-700" },
    ];
    return (
        <div className="space-y-6">
            <header className="flex items-center justify-between gap-4 overflow-hidden rounded-2xl bg-[#1e3a5f] p-6 text-white shadow-xl sm:p-8">
                <div className="min-w-0">
                    <h1 className="text-2xl font-bold sm:text-3xl">Robot Knowledge Dashboard</h1>
                    <p className="mt-2 text-sm text-blue-100 sm:text-base">ศูนย์จัดการข้อมูลและองค์ความรู้สำหรับหุ่นยนต์</p>
                </div>
                <div className="hidden shrink-0 rounded-2xl border border-blue-200/20 bg-white/10 p-5 sm:block">
                    <Bot size={48} strokeWidth={1.5} className="text-blue-200" aria-hidden="true" />
                </div>
            </header>
            <section aria-label="ภาพรวม" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {summary.map(item => <SummaryCard key={item.label} {...item} />)}
            </section>
            <section className="rounded-2xl bg-white p-6 shadow-sm"><h2 className="text-lg font-semibold text-slate-800">การอนุมัติแหล่งข้อมูล</h2><p className="mt-2 text-sm text-slate-600">อนุมัติแล้ว {Object.values(sourceApprovals).filter(Boolean).length} / {Object.keys(sourceApprovals).length} แหล่งข้อมูล</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{Object.entries({departments:'แผนกวิชา',programs:'สาขาวิชา',subjects:'รายวิชา',teacher_schedule:'ตารางสอน',assembly:'การเข้าแถว',attendance:'การเข้าเรียน',attendance_risk:'นักเรียนที่ควรติดตาม'}).map(([key,label])=><div key={key} className="flex justify-between rounded-xl bg-slate-50 p-3 text-sm"><span>{label}</span><span className={sourceApprovals[key]?'text-emerald-700':'text-slate-500'}>{sourceApprovals[key]?'อนุมัติแล้ว':'ยังไม่อนุมัติ'}</span></div>)}</div></section>
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                {groups.map(group => <StatusPanel key={group.key} group={group} data={counts[group.key]} />)}
            </div>
            <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-slate-600">
                <Layers size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                สถานะเผยแพร่เป็นจำนวนรายการตามสถานะที่บันทึก จำนวนที่หุ่นยนต์เข้าถึงได้อาจแตกต่างกัน
            </p>
        </div>
    );
}

Dashboard.layout = (page) => (
    <AdminLayout title="Robot Dashboard">{page}</AdminLayout>
);
