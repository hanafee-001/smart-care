import { useEffect, useMemo, useState } from "react";
import { ShieldCheck, KeyRound, UsersRound, Search, ChevronDown, Lock, Check, RefreshCw, AlertCircle, Save } from "lucide-react";
import DetailDrawer from "@/admin/Components/DetailDrawer";
import { getPermissionGroupUi } from "@/admin/config/permissionGroupUi";

const DASHBOARD = "robot.dashboard.view";
const TABS = [
    { key: "all", label: "สิทธิ์ทั้งหมด" },
    { key: "role", label: "บทบาท" },
    { key: "direct", label: "กำหนดสิทธิ์" },
];

function SourcePill({ direct = false, children, title }) {
    return <span title={title} className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${direct ? "bg-violet-50 text-violet-700" : "bg-teal-50 text-teal-700"}`}>
        {direct ? <KeyRound size={12} aria-hidden="true" /> : <ShieldCheck size={12} aria-hidden="true" />}{children}
    </span>;
}

function Metric({ icon: Icon, label, count, tone }) {
    return <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
        <Icon size={19} className={tone} aria-hidden="true" />
        <div className="mt-2 text-2xl font-semibold tabular-nums text-slate-800">{count}</div>
        <div className="mt-1 text-xs text-slate-500 sm:text-sm">{label}</div>
    </div>;
}

function PermissionGroup({ group, items, open, onToggle, children }) {
    const { label, icon: Icon, tone } = getPermissionGroupUi(group);
    return <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full items-center gap-3 p-3 text-left hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon size={20} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1"><span className="block font-semibold text-slate-800">{label}</span><span className="block text-xs text-slate-500">{items.length} สิทธิ์</span></span>
            <ChevronDown size={18} className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        {open && <div className="divide-y divide-slate-100 border-t border-slate-200">{children}</div>}
    </section>;
}

function PermissionRow({ permission }) {
    return <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:flex-nowrap">
        <div className="min-w-0 flex-1"><div className="break-words text-sm font-medium text-slate-800">{permission.label}</div><div title={permission.english || undefined} className="mt-1 break-all text-xs text-slate-500">{permission.name}</div></div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {!!permission.roles.length && <SourcePill title={permission.roles.join(", ")}>Role</SourcePill>}
            {permission.direct && <SourcePill direct>Direct</SourcePill>}
        </div>
    </div>;
}

export default function UserAccessDrawer({ user, onClose }) {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [saved, setSaved] = useState(false);
    const [busy, setBusy] = useState(false);
    const [granted, setGranted] = useState(false);
    const [query, setQuery] = useState("");
    const [expanded, setExpanded] = useState([]);
    const [tab, setTab] = useState("all");
    const [robotOpen, setRobotOpen] = useState(true);
    const [attempt, setAttempt] = useState(0);
    const [conflict, setConflict] = useState(false);
    const [confirmClose, setConfirmClose] = useState(false);
    const base = `/admin/users/${user.id}/access`;

    useEffect(() => {
        const controller = new AbortController();
        setError(""); setData(null); setSaved(false); setConflict(false); setConfirmClose(false);
        window.axios.get(base, { signal: controller.signal }).then(({ data: result }) => {
            if (controller.signal.aborted) return;
            setData(result); setGranted(result.dashboard.direct);
        }).catch(() => {
            if (!controller.signal.aborted) setError("โหลดสิทธิ์ไม่สำเร็จ");
        });
        return () => controller.abort();
    }, [base, attempt]);

    const dashboard = data?.dashboard;
    const dirty = !!dashboard?.editable && granted !== dashboard.direct;
    const permissions = data?.permissions || [];
    const groups = useMemo(() => {
        const map = new Map();
        const term = query.trim().toLowerCase();
        for (const p of data?.permissions || []) {
            const group = p.group || "other";
            const label = getPermissionGroupUi(group).label;
            if (![p.name, p.label, p.english, group, label, ...p.roles].join(" ").toLowerCase().includes(term)) continue;
            if (!map.has(group)) map.set(group, []);
            map.get(group).push(p);
        }
        return [...map.entries()].sort(([a], [b]) => a === b ? 0 : a === "robot" ? -1 : b === "robot" ? 1 : getPermissionGroupUi(a).label.localeCompare(getPermissionGroupUi(b).label, "th"));
    }, [data, query]);
    const inheritedCount = permissions.filter(p => p.roles.length > 0).length;
    const directCount = permissions.filter(p => p.direct).length;
    const dashboardPermission = permissions.find(p => p.name === DASHBOARD);
    const matchingCount = groups.reduce((total, [, items]) => total + items.length, 0);

    async function save() {
        if (busy || conflict || !dirty) return;
        setBusy(true); setError(""); setSaved(false); setConfirmClose(false);
        try {
            const { data: result } = await window.axios.put(`${base}/robot-dashboard`, {
                granted, expected: dashboard.direct,
            });
            setData(result); setGranted(result.dashboard.direct); setSaved(true);
        } catch (e) {
            if (e.response?.status === 409) {
                setConflict(true); setError("สิทธิ์มีการเปลี่ยนแปลง กรุณาโหลดข้อมูลใหม่");
            } else setError("บันทึกสิทธิ์ไม่สำเร็จ");
        } finally { setBusy(false); }
    }
    function close() {
        if (busy) return;
        if (dirty) { setConfirmClose(true); return; }
        onClose();
    }
    function changeTab(key) { setTab(key); setQuery(""); setExpanded([]); setRobotOpen(true); }
    function changeGrant(e) { setGranted(e.target.checked); setSaved(false); setConfirmClose(false); }

    const footer = <div className="space-y-2">
        {confirmClose && <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            <span>ละทิ้งการเปลี่ยนแปลงที่ยังไม่บันทึก?</span>
            <div className="flex gap-3"><button type="button" onClick={() => setConfirmClose(false)} className="font-medium underline">กลับไปแก้ไข</button><button type="button" onClick={onClose} className="font-semibold underline">ละทิ้ง</button></div>
        </div>}
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm" aria-live="polite">
                {busy ? <span className="text-slate-500">กำลังบันทึก...</span> : dirty ? <span className="text-amber-700">ยังไม่บันทึก</span> : saved ? <span className="inline-flex items-center gap-1 text-emerald-700"><Check size={16} /> บันทึกแล้ว</span> : null}
            </div>
            <div className="ml-auto flex gap-2">
                <button type="button" disabled={busy} onClick={close} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">ปิด</button>
                {dashboard?.editable && (tab === "direct" || dirty) && <button type="button" disabled={busy || conflict || !dirty} onClick={save} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-45"><Save size={16} aria-hidden="true" /> บันทึกสิทธิ์</button>}
            </div>
        </div>
    </div>;

    return <DetailDrawer title="จัดการสิทธิ์ผู้ใช้งาน" subtitle={user.name} headerTheme="navy" headerLeading={<span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-xl font-semibold text-white" aria-hidden="true">{Array.from(user.name?.trim() || "U")[0]}</span>} onClose={close} footer={footer}>
        {error && <div role="alert" className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={17} aria-hidden="true" /><span className="flex-1">{error}</span><button type="button" disabled={busy} onClick={() => setAttempt(x => x + 1)} className="inline-flex items-center gap-1 font-medium underline"><RefreshCw size={14} /> โหลดใหม่</button></div>}
        {!data && !error && <p role="status" className="py-8 text-center text-sm text-slate-500">กำลังโหลดสิทธิ์...</p>}
        {data && <div className="space-y-5">
            <div className="flex flex-wrap gap-2">{data.roles.map(r => <span key={r.name} title={r.name} className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800"><ShieldCheck size={14} aria-hidden="true" />{r.label}</span>)}{!data.roles.length && <span className="text-sm text-slate-500">ไม่มีบทบาท</span>}</div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <Metric icon={UsersRound} label="บทบาท" count={data.roles.length} tone="text-blue-600" />
                <Metric icon={ShieldCheck} label="สิทธิ์จากบทบาท" count={inheritedCount} tone="text-teal-600" />
                <Metric icon={KeyRound} label="สิทธิ์โดยตรง" count={directCount} tone="text-violet-600" />
            </div>
            <nav aria-label="ส่วนจัดการสิทธิ์" className="flex border-b border-slate-200">
                {TABS.map(t => <button key={t.key} type="button" aria-current={tab === t.key ? "true" : undefined} onClick={() => changeTab(t.key)} className={`flex-1 border-b-2 px-1 py-3 text-center text-sm font-medium ${tab === t.key ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>{t.label}</button>)}
            </nav>
            {tab === "all" && <section className="space-y-3">
                <div className="relative"><Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" /><input aria-label="ค้นหาสิทธิ์" value={query} onChange={e => {
                    const value = e.target.value; setQuery(value);
                    setExpanded(value.trim() ? [...new Set(permissions.map(p => p.group || "other"))] : []);
                }} placeholder="ค้นหาสิทธิ์..." className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm focus:border-blue-500 focus:ring-blue-500" /></div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"><span className="font-medium text-slate-600">{query.trim() ? `${matchingCount} / ${permissions.length}` : permissions.length} สิทธิ์รวม</span><div className="flex gap-3 text-blue-700"><button type="button" onClick={() => setExpanded(groups.map(([g]) => g))}>ขยายทั้งหมด</button><button type="button" onClick={() => setExpanded([])}>ย่อทั้งหมด</button></div></div>
                {groups.map(([group, items]) => <PermissionGroup key={group} group={group} items={items} open={expanded.includes(group)} onToggle={() => setExpanded(old => old.includes(group) ? old.filter(g => g !== group) : [...old, group])}>{items.map(p => <PermissionRow key={p.name} permission={p} />)}</PermissionGroup>)}
                {!groups.length && <p className="py-8 text-center text-sm text-slate-500">ไม่พบสิทธิ์</p>}
                <p className="text-xs text-slate-500">สิทธิ์ web guard · ไม่รวมขอบเขตข้อมูลและเงื่อนไขงาน</p>
            </section>}
            {tab === "role" && <section className="space-y-2">
                {data.roles.map(r => <div key={r.name} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"><span className="rounded-lg bg-blue-50 p-2.5 text-blue-700"><ShieldCheck size={20} aria-hidden="true" /></span><div className="min-w-0 flex-1"><div className="font-medium">{r.label}</div><div className="break-all text-xs text-slate-500">{r.name}</div></div><Lock size={17} className="text-slate-400" aria-label="อ่านอย่างเดียว" /></div>)}
                {!data.roles.length && <p className="py-6 text-center text-sm text-slate-500">ไม่มีบทบาท</p>}
                <p className="text-xs text-slate-500">บทบาทแสดงเพื่อการตรวจสอบเท่านั้น</p>
            </section>}
            {tab === "direct" && <section className="space-y-3">
                <div className="flex items-center justify-between gap-2"><h3 className="font-semibold text-slate-800">สิทธิ์ที่กำหนดได้</h3>{!dashboard.editable && <span className="inline-flex items-center gap-1 text-xs text-slate-500" title="อนุญาตเฉพาะ Programmer ที่มีสิทธิ์มอบหมาย แก้ไขบัญชีบุคลากรที่ได้รับอนุญาต ยกเว้นบัญชีตนเองและบัญชีที่ได้รับการคุ้มครอง"><Lock size={14} aria-hidden="true" /> อ่านอย่างเดียว</span>}</div>
                <PermissionGroup group="robot" items={dashboard.available ? [DASHBOARD] : []} open={robotOpen} onToggle={() => setRobotOpen(old => !old)}>
                    <div className="p-4">
                        <div className="flex items-center justify-between gap-3"><div className="min-w-0 flex-1"><div className="text-sm font-medium">{dashboardPermission?.label || "ดูแดชบอร์ดหุ่นยนต์"}</div><div className="mt-1 break-all text-xs text-slate-500">{DASHBOARD}</div></div>
                            <label className={`relative inline-flex shrink-0 items-center ${busy || conflict || !dashboard.editable ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}><input type="checkbox" role="switch" aria-label="ให้สิทธิ์ Robot Dashboard โดยตรง" checked={granted} disabled={busy || conflict || !dashboard.editable} onChange={changeGrant} className="peer sr-only" /><span aria-hidden="true" className="h-6 w-11 rounded-full bg-slate-300 transition-colors after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-blue-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 peer-focus-visible:ring-offset-2" /></label>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2">{dashboard.inherited && <SourcePill title={dashboardPermission?.roles?.join(", ")}>Role</SourcePill>}{dashboard.direct && <SourcePill direct>Direct</SourcePill>}<span className={`text-xs font-medium ${dashboard.direct || dashboard.inherited ? "text-emerald-700" : "text-slate-500"}`}>{dashboard.direct || dashboard.inherited ? "มีสิทธิ์แล้ว" : "ยังไม่มีสิทธิ์"}</span></div>
                        {!dashboard.available ? <p className="mt-2 text-xs text-slate-500">ยังไม่ได้ติดตั้ง Permission นี้</p> : dashboard.inherited && <p className="mt-2 text-xs text-slate-500">ถอนสิทธิ์โดยตรงแล้ว สิทธิ์จากบทบาทยังคงอยู่</p>}
                    </div>
                </PermissionGroup>
                {permissions.some(p => p.direct && p.name !== DASHBOARD) && <div className="space-y-2"><h3 className="text-sm font-semibold text-slate-700">สิทธิ์โดยตรงอื่น ๆ <span className="font-normal text-slate-500">(อ่านอย่างเดียว)</span></h3><div className="divide-y divide-slate-100 rounded-xl border border-slate-200">{permissions.filter(p => p.direct && p.name !== DASHBOARD).map(p => <PermissionRow key={p.name} permission={p} />)}</div></div>}
            </section>}
        </div>}
    </DetailDrawer>;
}
