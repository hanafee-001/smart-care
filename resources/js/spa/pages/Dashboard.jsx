import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
    const { user } = useAuth();

    return (
        <div className="bg-white rounded-2xl shadow-xl p-6 min-h-[calc(100vh-200px)]">
            <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
            <p className="mt-2 text-slate-600">Welcome {user?.name}</p>
        </div>
    );
}