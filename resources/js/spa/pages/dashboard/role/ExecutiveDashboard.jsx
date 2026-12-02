import StatCard from "../components/StatCard";

export default function ExecutiveDashboard({ dashboard, onRefresh }) {
    const stats = dashboard?.stats || {};
    const topRiskStudents = dashboard?.top_risk_students || [];
    const pendingAttendance = dashboard?.pending_attendance || [];

    return (
        <div className="space-y-4 p-4 pb-24">
            <div className="rounded-2xl bg-gradient-to-r from-slate-800 to-blue-800 p-5 text-white shadow-xl">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <div className="text-sm text-white/80">
                            {dashboard?.today?.date_th}
                        </div>
                        <h1 className="mt-1 text-2xl font-black">
                            Dashboard ผู้บริหาร
                        </h1>
                        <p className="mt-1 text-sm text-white/80">
                            {dashboard?.scope?.division_name || "ภาพรวมทั้งวิทยาลัย"}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onRefresh}
                        className="rounded-xl bg-white/15 px-4 py-2 text-sm font-bold text-white hover:bg-white/25"
                    >
                        รีเฟรชข้อมูล
                    </button>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="นักเรียนทั้งหมด" value={stats.total_students} tone="blue" />
                <StatCard title="มาเรียนวันนี้" value={stats.present_today} tone="green" />
                <StatCard title="ขาดวันนี้" value={stats.absent_today} tone="red" />
                <StatCard title="สายวันนี้" value={stats.late_today} tone="amber" />
                <StatCard title="ลาวันนี้" value={stats.leave_today} tone="violet" />
                <StatCard title="ยังไม่ส่งเช็คชื่อ" value={stats.pending_attendance} tone="amber" />
                <StatCard title="นักเรียนเสี่ยง" value={stats.risk_students} tone="red" />
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
                <div className="rounded-2xl bg-white p-5 shadow-xl">
                    <h2 className="text-lg font-black text-slate-800">
                        นักเรียนเสี่ยงสูง
                    </h2>

                    <div className="mt-4 space-y-2">
                        {topRiskStudents.length > 0 ? (
                            topRiskStudents.map((student) => (
                                <div key={student.id} className="rounded-xl border border-red-100 bg-red-50 p-3">
                                    <div className="font-black text-slate-800">
                                        {student.full_name}
                                    </div>
                                    <div className="text-sm text-slate-500">
                                        {student.student_code} | {student.group_code}
                                    </div>
                                    <div className="mt-1 text-sm text-red-700">
                                        ขาด {student.absent_count} ครั้ง / สาย {student.late_count} ครั้ง
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                                ยังไม่พบนักเรียนเสี่ยงสูง
                            </div>
                        )}
                    </div>
                </div>

                <div className="rounded-2xl bg-white p-5 shadow-xl">
                    <h2 className="text-lg font-black text-slate-800">
                        คาบที่ยังไม่ส่งผลเช็คชื่อ
                    </h2>

                    <div className="mt-4 space-y-2">
                        {pendingAttendance.length > 0 ? (
                            pendingAttendance.map((item) => (
                                <div key={item.id} className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                                    <div className="font-bold text-amber-800">
                                        {item.period_label} | {item.subject_code}
                                    </div>
                                    <div className="text-sm text-slate-700">
                                        {item.subject_name}
                                    </div>
                                    <div className="text-sm text-slate-500">
                                        {item.group_names} | {item.teacher_name}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                                ไม่มีคาบค้างส่งเช็คชื่อ
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}