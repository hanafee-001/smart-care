// Classification mirrors the inspected baseline seeder, for display only.
// It is not an authorization rule or proof that a role is currently seeded.
const baseline = new Set(["programmer", "admin", "executive", "teacher", "officer", "student", "guardian", "teaching_supervision_manager"]);
export default function RoleTable({ roles, selectedId, onSelect }) {
    return <div className="overflow-x-auto"><table className="w-full border-collapse">
        <thead><tr className="border-b bg-slate-50 text-left text-sm text-slate-600"><th className="p-3">บทบาท</th><th className="p-3">ประเภทอ้างอิง</th><th className="p-3">Guard</th><th className="p-3 text-right">สมาชิก</th><th className="p-3 text-right">สิทธิ์</th><th className="p-3">รายละเอียด</th></tr></thead>
        <tbody>{roles.map(r => <tr key={r.id} className={`border-b text-sm hover:bg-slate-50 ${selectedId === r.id ? "bg-blue-50" : ""}`}>
            <td className="p-3"><div className="font-medium">{r.display_name_th || r.name}</div><div className="break-all text-xs text-slate-500">{r.name}</div>{r.display_name_en && <div className="text-xs text-slate-500">{r.display_name_en}</div>}{r.description && <div className="text-xs text-slate-500">{r.description}</div>}</td>
            <td className="p-3">{r.name === "teaching_supervision_manager" && r.guard_name === "web" ? "Secondary Role เดิม" : baseline.has(r.name) && r.guard_name === "web" ? "บทบาทมาตรฐานเดิม" : "บทบาทอื่น (ยังไม่จัดประเภท)"}</td><td className="p-3">{r.guard_name}</td><td className="p-3 text-right">{r.users_count}</td><td className="p-3 text-right">{r.permissions.length}</td><td className="p-3"><button type="button" aria-haspopup="dialog" aria-label={`ดูสิทธิ์ ${r.display_name_th || r.name}`} onClick={() => onSelect(r.id)} className="rounded-lg border border-blue-200 px-3 py-2 text-blue-700">ดูสิทธิ์</button></td>
        </tr>)}{!roles.length && <tr><td colSpan={6} className="p-4 text-center text-slate-500">ไม่พบบทบาท</td></tr>}</tbody>
    </table></div>;
}
