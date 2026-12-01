import { useState } from "react";
import { router } from "@inertiajs/react";
import { History, PlusCircle, MinusCircle } from "lucide-react";
import AdminLayout from "../../layouts/AdminLayout";
import DetailDrawer from "../../Components/DetailDrawer";
import { formatThaiDateLong } from "@/utils/thaiDate";

function dateLabel(value) {
    if (!value) return "—";
    return `${formatThaiDateLong(value.slice(0, 10))} · ${value.slice(11, 16)}`;
}
function person(name, id) { return name || `บัญชี #${id}`; }
function Action({ row }) {
    const grant = Number(row.direct_after) === 1;
    const Icon = grant ? PlusCircle : MinusCircle;
    return <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${grant ? "bg-green-100 text-green-700" : "bg-red-50 text-red-700"}`}><Icon size={14}/>{grant ? "เพิ่มสิทธิ์" : "ถอนสิทธิ์"}</span>;
}
export default function Index({ logs, filters = {} }) {
    const [target, setTarget] = useState(filters.target_id || "");
    const [action, setAction] = useState(filters.action || "");
    const [selected, setSelected] = useState(null);
    function search(e) {
        e.preventDefault();
        router.get("/admin/access-audit", { target_id: target || undefined, action: action || undefined }, { preserveState: true, replace: true });
    }
    return <div className="space-y-6">
        <section className="rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800"><History className="text-blue-600"/>ประวัติการกำหนดสิทธิ์</h1><p className="mt-1 text-sm text-slate-500">การเพิ่มและถอนสิทธิ์ Robot โดยตรง</p></div>
                <a href="/admin/users" className="rounded-xl border px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">กลับหน้าผู้ใช้งาน</a>
            </div>
        </section>
        <section className="rounded-2xl bg-white p-6 shadow-xl">
            <form onSubmit={search} className="mb-5 flex flex-wrap items-end gap-3">
                <label className="flex-1 text-sm">รหัสผู้ใช้<input type="number" min="1" value={target} onChange={e=>setTarget(e.target.value)} className="mt-1 w-full rounded-xl border-slate-300" placeholder="ทุกบัญชี"/></label>
                <label className="flex-1 text-sm">การดำเนินการ<select value={action} onChange={e=>setAction(e.target.value)} className="mt-1 w-full rounded-xl border-slate-300"><option value="">ทั้งหมด</option><option value="grant">เพิ่มสิทธิ์</option><option value="revoke">ถอนสิทธิ์</option></select></label>
                <button className="rounded-xl bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">ค้นหา</button>
            </form>
            <div className="overflow-x-auto"><table className="w-full border-collapse text-left text-sm"><thead><tr className="border-b bg-slate-50 text-slate-600">{["วันเวลา","ผู้ดำเนินการ","ผู้รับสิทธิ์","รายการ","จัดการ"].map(label=><th key={label} className="p-3">{label}</th>)}</tr></thead><tbody>
                {logs.data.map(row=><tr key={row.id} className="border-b hover:bg-slate-50"><td className="whitespace-nowrap p-3">{dateLabel(row.created_at)}</td><td className="p-3">{person(row.actor_name,row.actor_id)}</td><td className="p-3">{person(row.target_name,row.target_id)}</td><td className="p-3"><Action row={row}/></td><td className="p-3"><button type="button" onClick={()=>setSelected(row)} className="rounded-lg border border-blue-200 px-3 py-2 text-blue-700 hover:bg-blue-50">ดูรายละเอียด</button></td></tr>)}
                {!logs.data.length && <tr><td colSpan={5} className="p-8 text-center text-slate-500">ไม่พบประวัติการเปลี่ยนแปลง</td></tr>}
            </tbody></table></div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm"><span>{logs.total} รายการ · หน้า {logs.current_page}/{logs.last_page}</span><div className="flex gap-2">{[["ก่อนหน้า",logs.prev_page_url],["ถัดไป",logs.next_page_url]].map(([label,url])=><button key={label} type="button" disabled={!url} onClick={()=>router.get(url)} className="rounded-lg border px-3 py-2 disabled:opacity-40">{label}</button>)}</div></div>
        </section>
        {selected && <DetailDrawer title="รายละเอียดการกำหนดสิทธิ์" subtitle={dateLabel(selected.created_at)} onClose={()=>setSelected(null)}>
            <div className="space-y-5"><Action row={selected}/><dl className="divide-y rounded-xl border border-slate-200">{[["ผู้ดำเนินการ",person(selected.actor_name,selected.actor_id)],["ผู้รับสิทธิ์",person(selected.target_name,selected.target_id)],["Permission",selected.permission],["Guard",selected.guard_name]].map(([label,value])=><div key={label} className="p-4"><dt className="text-sm text-slate-500">{label}</dt><dd className="mt-1 break-all font-medium">{value}</dd></div>)}</dl><div className="grid grid-cols-2 gap-3">{[["ก่อนเปลี่ยน",selected.direct_before],["หลังเปลี่ยน",selected.direct_after]].map(([label,value])=><div key={label} className="rounded-xl bg-slate-50 p-4"><div className="text-sm text-slate-500">{label}</div><div className="mt-2 font-semibold">{Number(value) ? "มีสิทธิ์โดยตรง" : "ไม่มีสิทธิ์โดยตรง"}</div></div>)}</div><p className="text-xs text-slate-500">ประวัตินี้ไม่รวมสิทธิ์ที่ได้รับผ่านบทบาท</p></div>
        </DetailDrawer>}
    </div>;
}
Index.layout = page => <AdminLayout title="ประวัติการกำหนดสิทธิ์">{page}</AdminLayout>;
