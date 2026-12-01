import { useMemo, useState } from "react";
import AdminLayout from "../../layouts/AdminLayout";
import PermissionTable from "./Components/PermissionTable";

export default function Index({ permissions = [] }) {
    const [search, setSearch] = useState("");
    const [group, setGroup] = useState("");
    const [guard, setGuard] = useState("");
    const groups = [...new Set(permissions.map(p => p.group || ""))].sort();
    const guards = [...new Set(permissions.map(p => p.guard_name))].sort();
    const [ungrouped, setUngrouped] = useState(false);
    const [page, setPage] = useState(1);
    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return permissions.filter(p => (!group || p.group === group)
            && (!ungrouped || !p.group)
            && (!guard || p.guard_name === guard)
            && [p.name, p.display_name_th, p.display_name_en, p.group,
                ...p.roles.map(r => r.name)].some(v => String(v || "").toLowerCase().includes(q)));
    }, [permissions, search, group, guard, ungrouped]);
    const pageSize = 20;
    const last = Math.max(1, Math.ceil(filtered.length / pageSize));
    const current = Math.min(page, last);
    const change = setter => e => { setter(e.target.value); setPage(1); };

    return (
        <div className="space-y-6">
            <div className="rounded-2xl bg-white p-4 shadow-xl">
                <h1 className="text-2xl font-bold text-slate-800">จัดการสิทธิ์ (Permission Catalog)</h1>
                <p className="mt-1 text-sm text-slate-500">รายการสิทธิ์ที่บันทึกในระบบ Smart Care — อ่านอย่างเดียว</p>
                <div className="my-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-blue-50 p-4">สิทธิ์ทั้งหมด <strong className="block text-2xl">{permissions.length}</strong></div>
                    <div className="rounded-xl bg-slate-50 p-4">กลุ่มที่มีชื่อ <strong className="block text-2xl">{groups.filter(Boolean).length}</strong></div>
                    <div className="rounded-xl bg-slate-50 p-4">ยังไม่จัดกลุ่ม <strong className="block text-2xl">{permissions.filter(p => !p.group).length}</strong></div>
                </div>
                <div className="mb-4 grid gap-3 md:grid-cols-3">
                    <label className="text-sm text-slate-600">ค้นหาชื่อสิทธิ์ / ชื่อบทบาท
                        <input className="mt-1 w-full rounded-xl border-slate-300" value={search} onChange={change(setSearch)} placeholder="เช่น robot.dashboard.view" />
                    </label>
                    <label className="text-sm text-slate-600">กลุ่มสิทธิ์
                        <select className="mt-1 w-full rounded-xl border-slate-300" value={group} onChange={e => {setGroup(e.target.value);setUngrouped(false);setPage(1);}}>
                            <option value="">ทุกกลุ่ม</option>
                            {groups.filter(Boolean).map(g => <option key={g} value={g}>{g}</option>)}
                        </select>
                    </label>
                    <label className="text-sm text-slate-600">Guard
                        <select className="mt-1 w-full rounded-xl border-slate-300" value={guard} onChange={change(setGuard)}>
                            <option value="">ทุก Guard</option>
                            {guards.map(g => <option key={g} value={g}>{g}</option>)}
                        </select>
                    </label>
                </div>
                <div className="mb-3 flex flex-wrap items-center gap-4 text-sm">
                    <label className="flex items-center gap-2"><input type="checkbox" checked={ungrouped} onChange={e => {setUngrouped(e.target.checked);setGroup("");setPage(1);}} /> เฉพาะสิทธิ์ที่ยังไม่จัดกลุ่ม</label>
                    <button type="button" className="text-blue-700 underline" onClick={() => {setSearch("");setGroup("");setGuard("");setUngrouped(false);setPage(1);}}>ล้างตัวกรอง</button>
                    <span className="ml-auto text-slate-500">พบ {filtered.length} รายการ</span>
                </div>
                <PermissionTable permissions={filtered.slice((current-1)*pageSize, current*pageSize)} />
                <div className="mt-4 flex items-center justify-between gap-2 text-sm">
                    <span>หน้า {current} / {last}</span>
                    <div className="flex gap-2">
                        <button type="button" disabled={current===1} onClick={() => setPage(current-1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">ก่อนหน้า</button>
                        <button type="button" disabled={current===last} onClick={() => setPage(current+1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">ถัดไป</button>
                    </div>
                </div>
                <p className="mt-4 text-xs text-slate-500">รายการในฐานข้อมูลไม่ได้ยืนยันว่าทุกสิทธิ์มี Route รองรับแล้ว และบทบาทในตารางไม่รวม Direct Permission หรือ Scope รายบุคคล</p>
            </div>
        </div>
    );
}

Index.layout = page => <AdminLayout title="จัดการสิทธิ์">{page}</AdminLayout>;
