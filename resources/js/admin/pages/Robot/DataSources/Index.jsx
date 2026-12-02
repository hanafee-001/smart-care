import { useState } from "react";
import { Database, Lock, Globe, Settings2 } from "lucide-react";
import AdminLayout from "../../../layouts/AdminLayout";
import SourceIcon from "./Components/SourceIcon";
import SourceModal from "./Components/SourceModal";
const secondary = "rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50";
export default function Index({ sources, canManage, canApprove, canApproveRestricted }) {
    const [filter,setFilter]=useState("all");
    const [selected,setSelected]=useState(null);
    const rows=sources.filter(s=>filter === "all" || s.access === filter);
    return <div className="space-y-6">
        <section className="rounded-2xl bg-white p-6 shadow-xl"><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="flex items-center gap-3 text-2xl font-bold text-slate-800"><Database className="text-indigo-600"/>แหล่งข้อมูล</h1></div><p className="mt-1 text-slate-600">กำหนดแผนการใช้ข้อมูลจาก Smart Care</p></section>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">{[["แหล่งข้อมูล",sources.length],["เสนอให้ใช้งาน",sources.filter(s=>s.requested).length],["อนุมัติแล้ว",sources.filter(s=>s.liveApproved || s.restrictedApproved).length],["จำกัดสิทธิ์",sources.filter(s=>s.access === "restricted").length]].map(([label,value])=><div key={label} className="rounded-2xl bg-white p-5 shadow-xl"><p className="text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-slate-800">{value}</p></div>)}</div>
        <section className="rounded-2xl bg-white p-6 shadow-xl space-y-4"><div className="flex flex-wrap gap-2">{[["all","ทั้งหมด"],["public","สาธารณะ"],["restricted","จำกัดสิทธิ์"]].map(([key,label])=><button type="button" key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)} className={`rounded-xl px-4 py-2 text-sm font-medium ${filter===key?"bg-indigo-600 text-white":"bg-slate-100 text-slate-700"}`}>{label}</button>)}</div>
        <div className="divide-y divide-slate-200">{rows.map(s=><div key={s.key} className="flex flex-wrap items-center gap-3 py-4"><SourceIcon sourceKey={s.key} /><div className="min-w-0 flex-1"><h2 className="font-semibold text-slate-800">{s.name}</h2><p className="flex items-center gap-1 text-sm text-slate-500">{s.access === "public" ? <Globe size={14} aria-hidden="true" /> : <Lock size={14} aria-hidden="true" />}{s.access === "public"?"สาธารณะ":"จำกัดสิทธิ์"} · {s.mode === "analytics"?"ข้อมูลสรุป":"อ่านข้อมูลล่าสุด"}</p></div><span className={`rounded-md px-2 py-1 text-xs ${(s.liveApproved || s.restrictedApproved)?"bg-emerald-50 text-emerald-800":s.requested?"bg-amber-50 text-amber-800":"bg-slate-100 text-slate-600"}`}>{(s.liveApproved || s.restrictedApproved)?"อนุมัติแล้ว":s.requested?"เสนอให้ใช้งาน":"ยังไม่เสนอ"}</span><button type="button" className={`${secondary} inline-flex items-center gap-2`} onClick={()=>setSelected(s)}><Settings2 size={16}/>{canManage||canApprove||canApproveRestricted?"ตั้งค่า":"รายละเอียด"}</button></div>)}</div></section>
        {selected && <SourceModal key={selected.key} source={selected} canManage={canManage} canApprove={canApprove} canApproveRestricted={canApproveRestricted} close={()=>setSelected(null)}/>}
    </div>;
}
Index.layout = page => <AdminLayout title="Data Sources">{page}</AdminLayout>;
