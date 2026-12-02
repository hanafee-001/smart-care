import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { BookOpenText, Plus, Upload, Download, CheckCircle, Clock, Pencil, Trash2, Layers, FileSpreadsheet, X } from 'lucide-react';
import AdminLayout from '../../../layouts/AdminLayout';
import AdminFormModal from '../../../Components/AdminFormModal';
import ConfirmActionModal from '../../../Components/ConfirmActionModal';
import ConfirmDeleteModal from '../../../Components/ConfirmDeleteModal';
const base='/admin/robot/knowledge';
const btn='rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50';
const primary='rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';
const field='w-full rounded-xl border-slate-300 text-sm';
const kinds={faq:'คำถามที่พบบ่อย',announcement:'ประกาศ',news:'ข่าวสาร',article:'บทความ'};
const statuses={draft:'ฉบับร่าง',reviewed:'ตรวจทานแล้ว',published:'เผยแพร่แล้ว',internal_published:'เผยแพร่ภายใน'};
const blank={kind:'faq',title:'',question:'',answer:'',source_label:'',category:'',tags:'',visibility:'internal'};
const makeRow=()=>({...blank});
function Edit({item,close}){
 const form=useForm(item?Object.fromEntries([...Object.keys(blank),'revision'].map(k=>[k,item[k]??''])):blank);
 const [discard,setDiscard]=useState(false);
 const cancel=()=>{if(!form.processing){if(form.isDirty)setDiscard(true);else close();}};
 const submit=e=>{e.preventDefault();const options={preserveScroll:true,onSuccess:close};item?form.put(`${base}/${item.id}`,options):form.post(base,options);};
 if(discard)return <ConfirmActionModal isOpen title="ยกเลิกการแก้ไข" message="ข้อมูลที่ยังไม่ได้บันทึกจะหายไป" onClose={()=>setDiscard(false)} onConfirm={close}/>;
 return <AdminFormModal isOpen title={item?'แก้ไของค์ความรู้':'เพิ่มองค์ความรู้'} onClose={cancel} maxWidth="max-w-2xl" footer={<div className="flex justify-end gap-2"><button className={btn} onClick={cancel} disabled={form.processing}>ยกเลิก</button><button className={primary} form="knowledge-edit" disabled={form.processing}>บันทึก</button></div>}><form id="knowledge-edit" onSubmit={submit} className="space-y-4">
 {item&&item.status!=='draft'&&<p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">การแก้ไขจะถอนการเผยแพร่และต้องตรวจทานใหม่</p>}
 <div className="grid gap-3 sm:grid-cols-2"><label>ประเภท<select className={field} value={form.data.kind} onChange={e=>form.setData('kind',e.target.value)}>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>ขอบเขต<select className={field} value={form.data.visibility} onChange={e=>form.setData('visibility',e.target.value)}><option value="internal">ภายใน</option><option value="public">สาธารณะ</option></select></label></div>
 {[["title","หัวข้อ"],["question","คำถาม"],["answer","เนื้อหา / คำตอบ"],["category","หมวดหมู่"],["tags","แท็ก (คั่นด้วยจุลภาค)"],["source_label","แหล่งที่มา"]].map(([k,label])=><label className="block text-sm font-medium" key={k}>{label}{k==='answer'||k==='question'?<textarea className={field} rows={k==='answer'?8:2} required={k==='answer'} value={form.data[k]} onChange={e=>form.setData(k,e.target.value)}/>:<input className={field} required={k==='title'} value={form.data[k]} onChange={e=>form.setData(k,e.target.value)}/>}</label>)}
 {Object.entries(form.errors).map(([k,v])=><p className="text-sm text-red-600" key={k}>{v}</p>)}
 </form></AdminFormModal>;
}
function BulkModal({close}){
 const form=useForm({items:[makeRow(),makeRow()]});
 const updateRow=(idx,key,val)=>{const next=form.data.items.map((r,i)=>i===idx?{...r,[key]:val}:r);form.setData('items',next);};
 const addRow=()=>{if(form.data.items.length<50)form.setData('items',[...form.data.items,makeRow()]);};
 const removeRow=(idx)=>{if(form.data.items.length>1)form.setData('items',form.data.items.filter((_,i)=>i!==idx));};
 const submit=e=>{e.preventDefault();form.post(`${base}/bulk`,{preserveScroll:true,onSuccess:close});};
 return <AdminFormModal isOpen title={`เพิ่มองค์ความรู้หลายรายการ (${form.data.items.length} รายการ)`} subtitle="ทุกรายการจะถูกสร้างเป็นฉบับร่างเพื่อให้ตรวจทานก่อนเผยแพร่" onClose={()=>!form.processing&&close()} maxWidth="max-w-4xl" footer={<div className="flex w-full items-center justify-between gap-2"><button type="button" className={btn} disabled={form.processing||form.data.items.length>=50} onClick={addRow}><Plus size={15} className="mr-1 inline"/>เพิ่มแถว</button><div className="flex gap-2"><button type="button" className={btn} onClick={close} disabled={form.processing}>ยกเลิก</button><button type="submit" form="knowledge-bulk" className={primary} disabled={form.processing}>{form.processing?'กำลังบันทึก…':`บันทึกทั้งหมด (${form.data.items.length})`}</button></div></div>}>
  <form id="knowledge-bulk" onSubmit={submit} className="space-y-4">
   {form.data.items.map((row,idx)=><div key={idx} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
    <div className="flex items-center justify-between"><span className="text-sm font-semibold text-indigo-900">รายการที่ {idx+1}</span>{form.data.items.length>1&&<button type="button" onClick={()=>removeRow(idx)} className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="ลบแถว"><X size={16}/></button>}</div>
    <div className="grid gap-3 sm:grid-cols-4">
     <label className="text-xs font-medium text-slate-700">ประเภท<select className={field+' mt-1'} value={row.kind} onChange={e=>updateRow(idx,'kind',e.target.value)}>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
     <label className="text-xs font-medium text-slate-700">ขอบเขต<select className={field+' mt-1'} value={row.visibility} onChange={e=>updateRow(idx,'visibility',e.target.value)}><option value="internal">ภายใน</option><option value="public">สาธารณะ</option></select></label>
     <label className="text-xs font-medium text-slate-700">หมวดหมู่<input className={field+' mt-1'} value={row.category} onChange={e=>updateRow(idx,'category',e.target.value)} placeholder="เช่น รับสมัคร"/></label>
     <label className="text-xs font-medium text-slate-700">แท็ก<input className={field+' mt-1'} value={row.tags} onChange={e=>updateRow(idx,'tags',e.target.value)} placeholder="คั่นด้วยจุลภาค"/></label>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
     <label className="text-xs font-medium text-slate-700">หัวข้อ <span className="text-red-600">*</span><input className={field+' mt-1'} required value={row.title} onChange={e=>updateRow(idx,'title',e.target.value)} placeholder="หัวข้อองค์ความรู้"/></label>
     <label className="text-xs font-medium text-slate-700">คำถาม (ถ้ามี)<input className={field+' mt-1'} value={row.question} onChange={e=>updateRow(idx,'question',e.target.value)} placeholder="ตัวอย่างคำถาม"/></label>
    </div>
    <label className="block text-xs font-medium text-slate-700">เนื้อหา / คำตอบ <span className="text-red-600">*</span><textarea className={field+' mt-1'} rows={3} required value={row.answer} onChange={e=>updateRow(idx,'answer',e.target.value)} placeholder="รายละเอียดคำตอบ..."/></label>
   </div>)}
   {Object.values(form.errors).length>0&&<div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{Object.values(form.errors).slice(0,5).map((v,i)=><p key={i}>{v}</p>)}</div>}
  </form>
 </AdminFormModal>;
}
function FileModal({item,close}){
 const form=useForm(item?{file:null,revision:item.revision}:{files:[]});
 const hasSelection=item?!!form.data.file:(form.data.files&&form.data.files.length>0);
 return <AdminFormModal isOpen title={item?'แนบไฟล์':'นำเข้าเอกสาร (รองรับหลายไฟล์ / หลายแถว)'} onClose={()=>!form.processing&&close()} maxWidth="max-w-lg" footer={<div className="flex justify-end gap-2"><button className={btn} disabled={form.processing} onClick={close}>ยกเลิก</button><button className={primary} form="knowledge-file" disabled={!hasSelection||form.processing}>{form.processing?'กำลังนำเข้า…':'บันทึก'}</button></div>}><form id="knowledge-file" className="space-y-3" onSubmit={e=>{e.preventDefault();form.post(item?`${base}/${item.id}/media`:`${base}/import`,{forceFormData:true,preserveScroll:true,onSuccess:close});}}>
  {item?<p className="text-sm text-slate-600">ไฟล์แนบส่วนตัว สูงสุด 5 MB</p>:<div className="space-y-2 rounded-xl bg-indigo-50 p-3 text-xs leading-relaxed text-indigo-900">
   <p className="font-semibold">นำเข้าได้หลายรายการพร้อมกัน 2 วิธี:</p>
   <ul className="list-disc space-y-1 pl-4">
    <li><strong>ไฟล์ CSV / XLSX ที่มีหัวคอลัมน์</strong> (`title`, `answer` ฯลฯ) — ระบบจะแตก <strong>1 แถว = 1 องค์ความรู้</strong> สูงสุด 500 แถว</li>
    <li><strong>เลือกหลายไฟล์พร้อมกัน</strong> (TXT, PDF, DOCX, CSV, XLSX สูงสุด 20 ไฟล์) — ระบบจะสร้างแยกตามไฟล์หรือแถวให้อัตโนมัติ</li>
   </ul>
   <a href={`${base}/template`} className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 underline hover:text-indigo-900"><FileSpreadsheet size={15}/>ดาวน์โหลดไฟล์ตัวอย่าง CSV (Template)</a>
  </div>}
  <input type="file" required multiple={!item} accept={item?'.jpg,.jpeg,.png,.pdf,.docx,.xlsx,.txt,.csv':'.txt,.csv,.pdf,.docx,.xlsx'} onChange={e=>item?form.setData('file',e.target.files[0]||null):form.setData('files',Array.from(e.target.files||[]))}/>
  {!item&&form.data.files?.length>0&&<p className="text-xs text-slate-600">เลือกแล้ว {form.data.files.length} ไฟล์: {form.data.files.map(f=>f.name).join(', ')}</p>}
  {Object.values(form.errors).map((v,i)=><p key={i} className="text-sm text-red-600">{v}</p>)}
 </form></AdminFormModal>;
}
function Action({action,close}){
 const {item,kind}=action;const form=useForm({revision:item.revision});
 const labels={review:'ตรวจทาน',publish:'เผยแพร่',withdraw:'ถอนเผยแพร่',delete:'ลบ'};
 const props={isOpen:true,title:`ยืนยัน${labels[kind]}`,message:kind==='publish'?`เผยแพร่ “${item.title}” แบบ${item.visibility==='public'?'สาธารณะ':'ภายใน'} ใช่หรือไม่?`:`${labels[kind]} “${item.title}” ใช่หรือไม่?`,processing:form.processing,onClose:()=>!form.processing&&close(),onConfirm:()=>{const options={preserveScroll:true,onSuccess:close,onError:()=>{}};kind==='delete'?form.delete(`${base}/${item.id}`,options):form.post(`${base}/${item.id}/${kind}`,options);}};
 return <>{kind==='delete'?<ConfirmDeleteModal {...props}/>:<ConfirmActionModal {...props} confirmColor={kind==='withdraw'?'red':'emerald'} confirmText={labels[kind]}/ >}{Object.values(form.errors).length>0&&<div className="fixed bottom-4 left-4 right-4 z-[10000] rounded-xl bg-red-50 p-4 text-red-700">{Object.values(form.errors).join(' · ')}</div>}</>;
}
export default function Index({items,search,abilities}){
 const [q,setQ]=useState(search||'');const [modal,setModal]=useState(null);const [selected,setSelected]=useState([]);const [applyAll,setApplyAll]=useState(false);const [bulkConfirm,setBulkConfirm]=useState(null);const [bulkBusy,setBulkBusy]=useState(false);const close=()=>setModal(null);
 const pageIds=items.data.map(i=>i.id);
 const allPageSelected=pageIds.length>0&&pageIds.every(id=>selected.includes(id));
 const toggleOne=id=>{setApplyAll(false);setSelected(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);};
 const togglePage=()=>{setApplyAll(false);setSelected(allPageSelected?[]:pageIds);};
 const selectAllPages=()=>{setApplyAll(true);setSelected(pageIds);};
 const clearSelection=()=>{setApplyAll(false);setSelected([]);};
 const bulkLabels={set_public:'ตั้งเป็นสาธารณะ',set_internal:'ตั้งเป็นภายใน',review:'ตรวจทานทั้งหมด',publish:'เผยแพร่ทั้งหมด'};
 const runBulk=()=>{if(!bulkConfirm||bulkBusy)return;setBulkBusy(true);router.post(`${base}/bulk-action`,{action:bulkConfirm,apply_all:applyAll,ids:applyAll?[]:selected,q},{preserveScroll:true,onSuccess:()=>{clearSelection();setBulkConfirm(null);},onFinish:()=>setBulkBusy(false)});};
 const activeCount=applyAll?items.total:selected.length;
 const canBulk=abilities.manage||abilities.review||abilities.publish;
 return <div className="space-y-6"><section className="rounded-2xl bg-white p-6 shadow-xl"><h1 className="flex items-center gap-3 text-2xl font-bold text-slate-800"><BookOpenText className="text-indigo-600"/>องค์ความรู้</h1><p className="mt-1 text-slate-600">จัดการเนื้อหา ตรวจทาน และเผยแพร่ข้อมูล</p><div className="mt-4 flex flex-wrap gap-2">{abilities.manage&&<><button className={primary} onClick={()=>setModal({type:'edit'})}><Plus size={16} className="mr-1 inline"/>เพิ่มองค์ความรู้</button><button className={btn} onClick={()=>setModal({type:'bulk'})}><Layers size={16} className="mr-1 inline"/>เพิ่มหลายรายการ</button><button className={btn} onClick={()=>setModal({type:'file'})}><Upload size={16} className="mr-1 inline"/>นำเข้า (หลายไฟล์/CSV)</button><a className={btn} href={`${base}/template`}><FileSpreadsheet size={16} className="mr-1 inline"/>ไฟล์ตัวอย่าง CSV</a><a className={btn} href={`${base}/export`}><Download size={16} className="mr-1 inline"/>ส่งออก CSV</a></>}</div></section>
 <section className="space-y-4 rounded-2xl bg-white p-6 shadow-xl"><form className="flex gap-2" onSubmit={e=>{e.preventDefault();clearSelection();router.get(base,{q},{preserveState:true});}}><input className={field} placeholder="ค้นหาหัวข้อ หมวดหมู่ หรือแท็ก" value={q} onChange={e=>setQ(e.target.value)}/><button className={btn}>ค้นหา</button></form>
 {canBulk&&items.data.length>0&&<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
  <div className="flex flex-wrap items-center gap-3">
   <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700"><input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-indigo-600" checked={applyAll||allPageSelected} onChange={togglePage}/>เลือกทั้งหน้านี้ ({pageIds.length})</label>
   {items.total>pageIds.length&&!applyAll&&<button type="button" onClick={selectAllPages} className="text-xs font-semibold text-indigo-700 underline hover:text-indigo-900">เลือกทั้งหมดทุกหน้า ({items.total} รายการ)</button>}
   {activeCount>0&&<span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-800">เลือกอยู่ {activeCount} รายการ{applyAll?' (ทุกหน้า)':''}</span>}
   {activeCount>0&&<button type="button" onClick={clearSelection} className="text-xs text-slate-500 underline hover:text-slate-700">ล้างการเลือก</button>}
  </div>
  <div className="flex flex-wrap gap-2">
   {abilities.manage&&<><button type="button" disabled={activeCount===0||bulkBusy} onClick={()=>setBulkConfirm('set_public')} className={btn}>ตั้งเป็นสาธารณะ</button><button type="button" disabled={activeCount===0||bulkBusy} onClick={()=>setBulkConfirm('set_internal')} className={btn}>ตั้งเป็นภายใน</button></>}
   {abilities.review&&<button type="button" disabled={activeCount===0||bulkBusy} onClick={()=>setBulkConfirm('review')} className={`${btn} text-emerald-700`}>ตรวจทานทั้งหมด</button>}
   {abilities.publish&&<button type="button" disabled={activeCount===0||bulkBusy} onClick={()=>setBulkConfirm('publish')} className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">เผยแพร่ทั้งหมด</button>}
  </div>
 </div>}
 <div className="divide-y divide-slate-200">{items.data.map(item=><div key={item.id} className="space-y-2 py-4"><div className="flex flex-wrap items-center gap-2">{canBulk&&<input type="checkbox" aria-label={`เลือก ${item.title}`} className="h-4 w-4 rounded border-slate-300 text-indigo-600" checked={applyAll||selected.includes(item.id)} onChange={()=>toggleOne(item.id)}/>}<h2 className="flex-1 font-semibold text-slate-800">{item.title}</h2><span className={`rounded-md px-2 py-1 text-xs ${item.status.includes('published')?'bg-emerald-50 text-emerald-800':'bg-amber-50 text-amber-800'}`}>{item.status.includes('published')?<CheckCircle size={14} className="mr-1 inline"/>:<Clock size={14} className="mr-1 inline"/>}{statuses[item.status]||item.status}</span></div><p className="text-sm text-slate-500">{kinds[item.kind]} · {item.visibility==='public'?'สาธารณะ':'ภายใน'} · {item.category||'ไม่ระบุหมวดหมู่'} · {item.tags||''}</p><details className="text-sm text-slate-600"><summary className="cursor-pointer">รายละเอียด</summary><p className="whitespace-pre-wrap break-words">{item.question}</p><p className="whitespace-pre-wrap break-words">{item.answer}</p><p>{item.source_label}</p></details><div className="flex flex-wrap gap-2">{abilities.manage&&<button className={btn} onClick={()=>setModal({type:'edit',item})}><Pencil size={14} className="inline"/> แก้ไข</button>}{abilities.manage&&item.status==='draft'&&<><button className={btn} onClick={()=>setModal({type:'file',item})}>แนบไฟล์</button><button className={`${btn} text-red-600`} onClick={()=>setModal({type:'action',kind:'delete',item})}><Trash2 size={14} className="inline"/> ลบ</button></>}{item.media_name&&<a className={btn} href={`${base}/${item.id}/media`}>ดาวน์โหลดไฟล์แนบ</a>}{abilities.review&&item.status==='draft'&&<button className={`${btn} text-emerald-700`} onClick={()=>setModal({type:'action',kind:'review',item})}>ตรวจทาน</button>}{abilities.publish&&item.status==='reviewed'&&<button className="rounded-xl bg-emerald-600 px-3 py-2 text-sm text-white" onClick={()=>setModal({type:'action',kind:'publish',item})}>เผยแพร่</button>}{abilities.publish&&item.status!=='draft'&&<button className={`${btn} text-red-600`} onClick={()=>setModal({type:'action',kind:'withdraw',item})}>ถอนเผยแพร่ / ตรวจทาน</button>}</div></div>)}{!items.data.length&&<p className="py-6 text-center text-slate-500">ไม่พบองค์ความรู้</p>}</div><div className="flex items-center justify-between text-sm">{items.prev_page_url?<Link className={btn} href={items.prev_page_url}>ก่อนหน้า</Link>:<span/>}<span>{items.current_page} / {items.last_page}</span>{items.next_page_url?<Link className={btn} href={items.next_page_url}>ถัดไป</Link>:<span/>}</div></section>
 {modal?.type==='edit'&&<Edit item={modal.item} close={close}/>}{modal?.type==='bulk'&&<BulkModal close={close}/>}{modal?.type==='file'&&<FileModal item={modal.item} close={close}/>}{modal?.type==='action'&&<Action action={modal} close={close}/>}
 {bulkConfirm&&<ConfirmActionModal isOpen title={`ยืนยัน${bulkLabels[bulkConfirm]}`} message={`ดำเนินการ “${bulkLabels[bulkConfirm]}” กับรายการที่เลือกจำนวน ${activeCount} รายการใช่หรือไม่?${bulkConfirm.startsWith('set_')?' (การเปลี่ยนขอบเขตจะรีเซ็ตสถานะเป็นฉบับร่างเพื่อให้ตรวจทานใหม่)':''}`} processing={bulkBusy} confirmColor="emerald" confirmText={bulkLabels[bulkConfirm]} onClose={()=>!bulkBusy&&setBulkConfirm(null)} onConfirm={runBulk}/>}</div>;
}
Index.layout=page=><AdminLayout title="Knowledge Management">{page}</AdminLayout>;
