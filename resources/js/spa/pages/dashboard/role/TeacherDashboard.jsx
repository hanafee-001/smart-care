import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import StatCard from "../components/StatCard";

export default function TeacherDashboard({ dashboard, onRefresh }) {
    const stats = dashboard?.stats || {};
    const currentSchedule = dashboard?.current_schedule;
    const pendingAttendance = dashboard?.pending_attendance || [];

    const [riskStudents, setRiskStudents] = useState(dashboard?.risk_students || []);

    useEffect(() => {
        loadAdvisorRiskStudents();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function loadAdvisorRiskStudents() {
        try {
            const response = await axios.get(
                "/api/teacher/advisor-attendance/risk-students",
                {
                    params: {
                        limit: 5,
                    },
                }
            );

            setRiskStudents(response.data.items || []);
        } catch (error) {
            setRiskStudents(dashboard?.risk_students || []);
        }
    }

    return (
        <div className="space-y-4 p-4 pb-24">
            <div className="rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-700 p-5 text-white shadow-xl">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <div className="text-sm text-white/80">
                            {dashboard?.today?.date_th}
                        </div>
                        <h1 className="mt-1 text-2xl font-black">
                            สวัสดี, {dashboard?.user?.name}
                        </h1>
                        <p className="mt-1 text-sm text-white/80">
                            Dashboard สำหรับครูผู้สอน / ครูที่ปรึกษา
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
                <StatCard title="คาบสอนวันนี้" value={stats.today_schedules} tone="blue" />
                <StatCard title="ส่งผลแล้ว" value={stats.submitted_sessions} tone="green" />
                <StatCard title="ยังไม่ส่ง" value={stats.pending_sessions} tone="amber" />
                <StatCard title="นักเรียนเสี่ยง" value={stats.advisor_risk_students} tone="red" />
            </div>

            <div className="grid gap-4 xl:grid-cols-3">
                <div className="rounded-2xl bg-white p-5 shadow-xl xl:col-span-2">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-black text-slate-800">
                                คาบปัจจุบัน / คาบถัดไป
                            </h2>
                            <p className="text-sm text-slate-500">
                                ใช้สำหรับไปเช็คชื่ออย่างรวดเร็ว
                            </p>
                        </div>
                    </div>

                    {currentSchedule ? (
                        <div className="mt-4 rounded-2xl border border-slate-200 p-4">
                            <div className="text-sm font-bold text-blue-700">
                                {currentSchedule.period_label}
                            </div>
                            <div className="mt-1 text-xl font-black text-slate-800">
                                {currentSchedule.subject_code} {currentSchedule.subject_name}
                            </div>
                            <div className="mt-1 text-sm text-slate-500">
                                กลุ่มเรียน: {currentSchedule.group_names}
                            </div>

                            <Link
                                to="/teacher/attendance"
                                className="mt-4 inline-flex rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
                            >
                                ไปเช็คชื่อ
                            </Link>
                        </div>
                    ) : (
                        <div className="mt-4 rounded-2xl bg-slate-50 p-5 text-sm text-slate-500">
                            วันนี้ไม่มีคาบถัดไปที่ต้องเช็คชื่อแล้ว
                        </div>
                    )}
                </div>

                <div className="rounded-2xl bg-white p-5 shadow-xl">
                    <h2 className="text-lg font-black text-slate-800">
                        งานที่ต้องทำ
                    </h2>

                    <div className="mt-4 space-y-2">
                        {pendingAttendance.length > 0 ? (
                            pendingAttendance.map((item) => (
                                <div
                                    key={item.id}
                                    className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm"
                                >
                                    <div className="font-bold text-amber-800">
                                        {item.period_label}
                                    </div>
                                    <div className="text-slate-700">
                                        {item.subject_code} {item.subject_name}
                                    </div>
                                    <div className="text-slate-500">
                                        {item.group_names}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
                                ไม่มีรายการค้างส่ง ดีมากครับ
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-xl">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h2 className="text-lg font-black text-slate-800">
                            นักเรียนที่ควรติดตาม
                        </h2>
                        <p className="text-sm text-slate-500">
                            ข้อมูลนับแยกตามรายวิชาในภาคเรียนปัจจุบัน
                        </p>
                    </div>

                    <Link
                        to="/teacher/advisor-attendance"
                        className="inline-flex w-fit rounded-xl bg-violet-50 px-4 py-2 text-sm font-black text-violet-700 hover:bg-violet-100"
                    >
                        ดูทั้งหมด
                    </Link>
                </div>

                {riskStudents.length > 0 ? (
                    <>
                        <div className="mt-4 space-y-3 md:hidden">
                            {riskStudents.map((student) => (
                                <Link
                                    key={`${student.student_id || student.id}-${student.subject_id || "x"}`}
                                    to={`/teacher/advisor-attendance?student_id=${student.student_id || student.id}&subject_id=${student.subject_id}`}
                                    className="block rounded-2xl border border-slate-100 p-4 shadow-sm transition hover:bg-violet-50"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="text-xs font-bold text-slate-400">
                                                {student.student_code}
                                            </div>
                                            <div className="mt-1 line-clamp-1 text-base font-black text-slate-800">
                                                {student.full_name}
                                            </div>
                                            <div className="mt-1 text-sm text-slate-500">
                                                กลุ่ม {student.group_name || student.group_code || "-"}
                                            </div>
                                        </div>

                                        <span className="shrink-0 rounded-full bg-red-50 px-3 py-1 text-sm font-black text-red-700">
                                            {student.absence_score_label || student.absent_count} ครั้ง
                                        </span>
                                    </div>

                                    <div className="mt-3 rounded-2xl bg-slate-50 p-3">
                                        <div className="text-xs font-bold text-slate-400">
                                            รายวิชา
                                        </div>
                                        <div className="mt-1 text-sm font-bold text-slate-700">
                                            {student.subject_code} {student.subject_name}
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>

                        <div className="mt-4 hidden overflow-x-auto md:block">
                            <table className="w-full border-collapse">
                                <thead>
                                    <tr className="border-b bg-slate-50 text-left text-sm text-slate-600">
                                        <th className="p-3">รหัส</th>
                                        <th className="p-3">ชื่อ-สกุล</th>
                                        <th className="p-3">กลุ่ม</th>
                                        <th className="p-3">รายวิชา</th>
                                        <th className="p-3 text-center">ขาดเทียบเท่า</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {riskStudents.map((student) => (
                                        <tr
                                            key={`${student.student_id || student.id}-${student.subject_id || "x"}`}
                                            className="border-b text-sm hover:bg-slate-50"
                                        >
                                            <td className="p-3">
                                                <Link
                                                    to={`/teacher/advisor-attendance?student_id=${student.student_id || student.id}&subject_id=${student.subject_id}`}
                                                    className="font-bold text-violet-700 hover:underline"
                                                >
                                                    {student.student_code}
                                                </Link>
                                            </td>
                                            <td className="p-3">
                                                <Link
                                                    to={`/teacher/advisor-attendance?student_id=${student.student_id || student.id}&subject_id=${student.subject_id}`}
                                                    className="font-black text-slate-800 hover:text-violet-700 hover:underline"
                                                >
                                                    {student.full_name}
                                                </Link>
                                            </td>
                                            <td className="p-3 text-slate-600">
                                                {student.group_name || student.group_code || "-"}
                                            </td>
                                            <td className="p-3 text-slate-700">
                                                {student.subject_code} {student.subject_name}
                                            </td>
                                            <td className="p-3 text-center">
                                                <span className="rounded-full bg-red-50 px-3 py-1 font-black text-red-700">
                                                    {student.absence_score_label || student.absent_count}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                ) : (
                    <div className="mt-4 rounded-xl bg-green-50 p-4 text-sm font-bold text-green-700">
                        ยังไม่พบนักเรียนที่ต้องติดตามในภาคเรียนนี้
                    </div>
                )}
            </div>
        </div>
    );
}
