export default function PermissionTable({ permissions }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
                <thead><tr className="border-b bg-slate-50 text-slate-600">
                    <th scope="col" className="p-3">Permission / ชื่อแสดงผล</th>
                    <th scope="col" className="p-3">Group / Guard</th>
                    <th scope="col" className="p-3">Role ที่ได้รับสิทธิ์</th>
                </tr></thead>
                <tbody>
                    {permissions.length === 0 && <tr><td colSpan={3} className="p-6 text-center text-slate-500">ไม่พบรายการ</td></tr>}
                    {permissions.map(p => <tr key={p.id} className="border-b align-top hover:bg-slate-50">
                        <td className="p-3"><div className="font-semibold text-slate-800">{p.display_name_th || p.name}</div>
                            <div className="break-all font-mono text-xs text-slate-600">{p.name}</div>
                            {p.display_name_en && <div className="text-xs text-slate-500">{p.display_name_en}</div>}
                        </td>
                        <td className="p-3"><div>{p.group || "ยังไม่จัดกลุ่ม"}</div><div className="text-xs text-slate-500">{p.guard_name}</div></td>
                        <td className="p-3"><div className="flex flex-wrap gap-1">
                            {p.roles.length ? p.roles.map(r => <span key={r.id} title={r.name} className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700">{r.display_name_th || r.name}</span>) : <span className="text-slate-500">ยังไม่มี Role</span>}
                        </div></td>
                    </tr>)}
                </tbody>
            </table>
        </div>
    );
}
