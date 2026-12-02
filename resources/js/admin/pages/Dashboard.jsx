import AdminLayout from "../layouts/AdminLayout";

export default function Dashboard() {
    return (
        <div className="rounded-2xl bg-white p-6 shadow-xl">
            <h1 className="text-2xl font-bold text-slate-800">
                Admin Dashboard
            </h1>
            <p className="mt-2 text-slate-600">
                ยินดีต้อนรับเข้าสู่ระบบผู้ดูแล
            </p>
        </div>
    );
}

Dashboard.layout = (page) => (
    <AdminLayout title="Dashboard">{page}</AdminLayout>
);