import { useEffect, useState } from "react";
import axios from "axios";
import TeacherDashboard from "./role/TeacherDashboard";
import ExecutiveDashboard from "./role/ExecutiveDashboard";
import EmptyState from "./components/EmptyState";

export default function DashboardIndex() {
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        loadDashboard();
    }, []);

    async function loadDashboard() {
        try {
            setLoading(true);
            setError("");

            const response = await axios.get("/api/dashboard");
            setDashboard(response.data);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    "ไม่สามารถโหลดข้อมูล Dashboard ได้"
            );
        } finally {
            setLoading(false);
        }
    }

    if (loading) {
        return (
            <div className="p-4">
                <div className="rounded-2xl text-white p-6 shadow-xl">
                    กำลังโหลด Dashboard...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-4">
                <div className="rounded-2xl bg-red-50 p-6 text-red-700 shadow-xl">
                    {error}
                </div>
            </div>
        );
    }

    if (dashboard?.dashboard_type === "teacher") {
        return <TeacherDashboard dashboard={dashboard} onRefresh={loadDashboard} />;
    }

    if (dashboard?.dashboard_type === "executive") {
        return <ExecutiveDashboard dashboard={dashboard} onRefresh={loadDashboard} />;
    }

    return (
        <EmptyState
            title="ยังไม่มี Dashboard"
            description={dashboard?.message || "ยังไม่มีข้อมูลสำหรับบทบาทนี้"}
        />
    );
}