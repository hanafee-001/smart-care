import { useMemo, useState } from "react";
import AdminLayout from "../../layouts/AdminLayout";
import RoleTable from "./Components/RoleTable";
import RolePermissionDrawer from "./Components/RolePermissionDrawer";

export default function Index({ roles = [] }) {
    const [search, setSearch] = useState("");
    const [guard, setGuard] = useState("");
    const [selectedId, setSelectedId] = useState(null);
    const guards = [...new Set(roles.map(r => r.guard_name))].sort();
    const filtered = useMemo(() => roles.filter(r => (!guard || r.guard_name === guard) &&
        [r.name, r.display_name_th, r.display_name_en, r.description].some(v => String(v || "").toLowerCase().includes(search.trim().toLowerCase()))), [roles, search, guard]);
    const selected = roles.find(r => r.id === selectedId);
    const selectRole = id => setSelectedId(id);
    return (
        <div className="space-y-6">
            <section className="rounded-2xl bg-white p-4 shadow-xl">
                <h1 className="text-2xl font-bold text-slate-800">จัดการบทบาท (Role Catalog)</h1>
                <p className="mt-1 text-sm text-slate-500">ตรวจสอบบทบาทและสิทธิ์ที่บันทึกไว้ในระบบ — อ่านอย่างเดียว</p>
                <div className="my-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-blue-50 p-4">บทบาททั้งหมด<strong className="block text-2xl">{roles.length}</strong></div>
                    <div className="rounded-xl bg-slate-50 p-4">บทบาทที่มีสมาชิก<strong className="block text-2xl">{roles.filter(r => r.users_count > 0).length}</strong></div>
                    <div className="rounded-xl bg-slate-50 p-4">ผลการค้นหา<strong className="block text-2xl">{filtered.length}</strong></div>
                </div>
                <div className="mb-4 grid gap-3 md:grid-cols-2">
                    <label className="text-sm">ค้นหาบทบาท<input className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2" value={search} onChange={e => setSearch(e.target.value)} placeholder="ชื่อไทย / อังกฤษ / Role" /></label>
                    <label className="text-sm">Guard<select className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2" value={guard} onChange={e => setGuard(e.target.value)}><option value="">ทุก Guard</option>{guards.map(g => <option key={g} value={g}>{g}</option>)}</select></label>
                </div>
                <RoleTable roles={filtered} selectedId={selectedId} onSelect={selectRole} />
            </section>
            {selected && (
                <RolePermissionDrawer
                    key={selected.id}
                    role={selected}
                    onClose={() => setSelectedId(null)}
                />
            )}
        </div>
    );
}
Index.layout = page => <AdminLayout title="จัดการบทบาท">{page}</AdminLayout>;
