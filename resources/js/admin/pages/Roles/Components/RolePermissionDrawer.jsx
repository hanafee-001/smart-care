import { useId, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import DetailDrawer from "../../../Components/DetailDrawer";

function PermissionGroup({ group, open, onToggle }) {
    const contentId = useId();
    return (
        <section className="overflow-hidden rounded-xl border border-slate-200">
            <h3>
                <button type="button" aria-expanded={open} aria-controls={contentId} onClick={onToggle} className="flex w-full items-center gap-3 bg-slate-50 px-4 py-3 text-left hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
                    <span className="min-w-0 flex-1 break-words text-sm font-semibold">{group.name || "ยังไม่จัดกลุ่ม"}</span>
                    <span className="shrink-0 rounded-full bg-white px-2 py-1 text-xs text-slate-600">{group.items.length} สิทธิ์</span>
                    <ChevronDown size={18} aria-hidden="true" className={`shrink-0 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
                </button>
            </h3>
            <div id={contentId} hidden={!open}>
                <ul className="divide-y divide-slate-100">
                    {group.items.map(p => (
                        <li key={p.id} className="px-4 py-3">
                            <div className="break-words text-sm font-medium text-slate-800">{p.display_name_th || p.name}</div>
                            <div className="mt-1 break-all font-mono text-xs text-slate-600">{p.name}</div>
                            {p.display_name_en && <div className="mt-1 break-words text-xs text-slate-500">{p.display_name_en}</div>}
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

export default function RolePermissionDrawer({ role, onClose }) {
    const [search, setSearch] = useState("");
    // null means default expansion; explicit Set preserves manual choices.
    const [expanded, setExpanded] = useState(null);
    const permissions = role.permissions || [];
    const allGroups = useMemo(() => {
        const groups = new Map();
        for (const p of permissions) {
            const name = p.group || "";
            if (!groups.has(name)) groups.set(name, []);
            groups.get(name).push(p);
        }
        return Array.from(groups, ([name, items]) => ({ name, items }));
    }, [permissions]);
    const query = search.trim().toLowerCase();
    const visibleGroups = allGroups.map(g => ({ ...g, items: g.items.filter(p =>
        [p.name, p.display_name_th, p.display_name_en, g.name || "ยังไม่จัดกลุ่ม"].some(v => String(v || "").toLowerCase().includes(query))
    ) })).filter(g => g.items.length);
    const opened = expanded ?? new Set(query || allGroups.length <= 2 ? visibleGroups.map(g => g.name) : visibleGroups.slice(0, 1).map(g => g.name));
    const found = visibleGroups.reduce((sum, g) => sum + g.items.length, 0);
    const toggle = name => {
        const next = new Set(opened);
        if (next.has(name)) next.delete(name); else next.add(name);
        setExpanded(next);
    };

    return (
        <DetailDrawer title={`สิทธิ์ของบทบาท: ${role.display_name_th || role.name}`} subtitle={`${role.name} · Guard: ${role.guard_name}`} onClose={onClose}
            footer={<div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-slate-500">อ่านอย่างเดียว · ไม่รวม Direct Permission หรือ Scope</p><button type="button" onClick={onClose} className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 sm:w-auto">ปิดรายละเอียด</button></div>}>
            {role.description && <p className="mb-4 text-sm text-slate-600">{role.description}</p>}
            <div className="grid grid-cols-3 gap-2">
                {[["สิทธิ์ทั้งหมด", permissions.length], ["กลุ่มสิทธิ์", allGroups.length], ["สมาชิก", role.users_count]].map(([label, count]) => (
                    <div key={label} className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-600">{label}</div><strong className="mt-1 block text-xl tabular-nums text-slate-800">{count}</strong></div>
                ))}
            </div>
            <label className="mt-5 block text-sm font-medium text-slate-700">
                ค้นหาสิทธิ์
                <span className="relative mt-1 block">
                    <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-3 text-slate-400" />
                    <input type="search" className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100" value={search} onChange={e => { setSearch(e.target.value); setExpanded(null); }} placeholder="ชื่อไทย / อังกฤษ / Permission / กลุ่ม" />
                </span>
            </label>
            <div className="my-4 flex flex-wrap items-center justify-between gap-2">
                <p aria-live="polite" className="text-xs text-slate-600">พบ {found} จาก {permissions.length} สิทธิ์</p>
                <div className="flex gap-2">
                    <button type="button" disabled={!visibleGroups.length} onClick={() => setExpanded(new Set(visibleGroups.map(g => g.name)))} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-blue-700 hover:bg-blue-50 disabled:opacity-50">ขยายทั้งหมด</button>
                    <button type="button" disabled={!visibleGroups.length} onClick={() => setExpanded(new Set())} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50">ย่อทั้งหมด</button>
                </div>
            </div>
            <div className="space-y-3">
                {visibleGroups.map(g => <PermissionGroup key={g.name} group={g} open={opened.has(g.name)} onToggle={() => toggle(g.name)} />)}
                {!visibleGroups.length && <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{permissions.length ? "ไม่พบสิทธิ์ที่ค้นหา" : "บทบาทนี้ยังไม่มีสิทธิ์"}</p>}
            </div>
        </DetailDrawer>
    );
}
