import { useState } from "react";
import { router, useForm } from "@inertiajs/react";
import { Database, Search, Pencil, Plus, Eye } from "lucide-react";
import AdminLayout from "../../../layouts/AdminLayout";
import DetailDrawer from "../../../Components/DetailDrawer";

const types = { department: "แผนกวิชา", program: "สาขาวิชา", subject: "รายวิชา" };
const labels = { draft: "ฉบับร่าง", reviewed: "ตรวจสอบแล้ว", published: "สถานะเผยแพร่", suspended: "ระงับ", archived: "เก็บถาวร" };
const base = "/admin/robot/public-data";
const button = "rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50";
function DraftDrawer({ row, type, editable, close }) {
    const { data, setData, put, errors, processing, isDirty } = useForm({ description: row.description || "", source_updated_at: row.source_updated_at, token: row.token });
    const [failure, setFailure] = useState("");
    const cancel = () => { if (!processing && (!isDirty || window.confirm("ละทิ้งการเปลี่ยนแปลง?"))) close(); };
    const submit = () => {
        setFailure("");
        put(`${base}/${type}/${row.id}`, { preserveScroll: true, onSuccess: close, onError: () => setFailure("บันทึกไม่สำเร็จ กรุณาตรวจข้อมูล") });
    };
    return <DetailDrawer title={editable ? "จัดเตรียมข้อมูลสาธารณะ" : "รายละเอียดข้อมูล"} subtitle={types[type]} onClose={cancel}
        footer={<div className="flex justify-end gap-2"><button type="button" className={button} onClick={cancel}>ปิด</button>{editable && <button type="button" disabled={processing} onClick={submit} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">บันทึกฉบับร่าง</button>}</div>}>
        <div className="space-y-5"><div className="rounded-xl bg-indigo-50 p-4"><p className="text-sm text-indigo-600">{row.code || "ไม่มีรหัส"}</p><h3 className="text-lg font-semibold text-slate-800">{row.title}</h3></div>
        {row.stale && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">ข้อมูลต้นทางเปลี่ยนแปลง</p>}
        {!row.active && <p className="text-sm text-red-700">ข้อมูลต้นทางปิดใช้งาน</p>}
        <label className="block text-sm font-medium text-slate-700">คำอธิบายสำหรับเผยแพร่<textarea rows={8} maxLength={5000} disabled={!editable || processing} value={data.description} onChange={e=>setData("description",e.target.value)} className="mt-2 w-full rounded-xl border-slate-300" placeholder="ระบุข้อมูลทั่วไปที่อนุญาตให้เผยแพร่"/></label>
        <p className="text-xs text-slate-500">ไม่ระบุข้อมูลส่วนบุคคลหรือข้อมูลภายใน</p>
        {(errors.description || failure) && <p role="alert" className="text-sm text-red-600">{errors.description || failure}</p>}
        </div></DetailDrawer>;
}
export default function Index({ rows, filters, abilities }) {
    const [search,setSearch] = useState(filters.search || "");
    const [selected,setSelected] = useState(null);
    const navigate = (type, page=1) => router.get(base,{type,search,page},{preserveState:true,replace:true});
    const editable = r => r.active && Boolean(r.code && r.source_updated_at) && (r.status === "draft" ? abilities.edit : !r.status && abilities.create);
    return <div className="space-y-6">
        <section className="rounded-2xl bg-white p-6 shadow-xl"><h1 className="flex items-center gap-3 text-2xl font-bold text-slate-800"><Database className="text-indigo-600"/>ข้อมูลสาธารณะ</h1><p className="mt-1 text-slate-600">จัดเตรียมข้อมูลสถานศึกษาสำหรับหุ่นยนต์</p></section>
        <section className="rounded-2xl bg-white p-6 shadow-xl space-y-5">
            <div className="flex flex-wrap gap-2">{Object.entries(types).map(([key,label])=><button key={key} type="button" onClick={()=>navigate(key)} className={`rounded-xl px-4 py-2 text-sm font-medium ${filters.type===key?"bg-indigo-600 text-white":"bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{label}</button>)}</div>
            <form onSubmit={e=>{e.preventDefault();navigate(filters.type);}} className="flex gap-2"><input value={search} maxLength={100} onChange={e=>setSearch(e.target.value)} placeholder="ค้นหารหัส / ชื่อ" aria-label="ค้นหาข้อมูล" className="min-w-0 flex-1 rounded-xl border-slate-300"/><button className="flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-white"><Search size={16}/>ค้นหา</button></form>
            <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-100 text-slate-700"><tr>{["รหัส","ชื่อ","สถานะ","จัดการ"].map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead><tbody>{rows.data.map(r=><tr key={r.id} className="border-b border-slate-200"><td className="p-3">{r.code || "—"}</td><td className="p-3 font-medium">{r.title}</td><td className="p-3"><span className="rounded-md bg-slate-100 px-2 py-1 text-slate-700">{labels[r.status] || r.status || "ยังไม่จัดเตรียม"}</span>{r.stale && <span className="ml-2 text-xs text-amber-700">ต้นทางเปลี่ยน</span>}{!r.active && <span className="ml-2 text-xs text-red-700">ปิดใช้งาน</span>}</td><td className="p-3"><button type="button" className={`${button} inline-flex items-center gap-1 whitespace-nowrap`} onClick={()=>setSelected(r)}>{editable(r)?(r.status?<Pencil size={15}/>:<Plus size={15}/>):<Eye size={15}/>} {editable(r)?(r.status?"แก้ไข":"จัดเตรียม"):"ดู"}</button></td></tr>)}{!rows.data.length && <tr><td colSpan={4} className="p-8 text-center text-slate-500">ไม่พบข้อมูล</td></tr>}</tbody></table></div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600"><span>{rows.total} รายการ · หน้า {rows.current_page}/{rows.last_page}</span><div className="flex gap-2"><button className={button} disabled={rows.current_page<=1} onClick={()=>navigate(filters.type,rows.current_page-1)}>ก่อนหน้า</button><button className={button} disabled={rows.current_page>=rows.last_page} onClick={()=>navigate(filters.type,rows.current_page+1)}>ถัดไป</button></div></div>
        </section>
        {selected && <DraftDrawer key={`${filters.type}-${selected.id}`} row={selected} type={filters.type} editable={editable(selected)} close={()=>setSelected(null)}/>}
    </div>;
}
Index.layout = page => <AdminLayout title="Public Data">{page}</AdminLayout>;
