import { LoaderCircle, RefreshCw, ShieldAlert } from "lucide-react";
import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import useTeachingSupervisionEvaluatorAccess from "../../hooks/useTeachingSupervisionEvaluatorAccess";

export default function RequireTeachingSupervisionEvaluator({ children }) {
    const { user } = useAuth();
    const location = useLocation();

    const permissions = Array.isArray(user?.permissions)
        ? user.permissions
        : [];

    const enabled = permissions.includes(
        "teaching-supervision.view-assigned"
    );

    const {
        hasActiveMembership,
        loading,
        error,
        refresh,
    } = useTeachingSupervisionEvaluatorAccess({
        userId: user?.id,
        enabled,
    });

    if (loading) {
        return (
            <div className="flex min-h-[18rem] items-center justify-center rounded-[2rem] border border-violet-100 bg-white/90 p-6 shadow-sm">
                <div className="text-center">
                    <LoaderCircle className="mx-auto h-9 w-9 animate-spin text-violet-600" />
                    <p className="mt-3 text-sm font-bold text-slate-600">
                        กำลังตรวจสอบสิทธิ์คณะกรรมการนิเทศ
                    </p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="rounded-[2rem] border border-amber-200 bg-white/90 p-6 text-center shadow-sm">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                    <ShieldAlert size={28} />
                </span>

                <h2 className="mt-4 text-lg font-black text-slate-800">
                    ตรวจสอบสิทธิ์ไม่สำเร็จ
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                    {error.message}
                </p>

                <button
                    type="button"
                    onClick={refresh}
                    className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-700"
                >
                    <RefreshCw size={17} />
                    ลองตรวจสอบอีกครั้ง
                </button>
            </div>
        );
    }

    if (!hasActiveMembership) {
        return (
            <Navigate
                to="/dashboard"
                replace
                state={{
                    from: location.pathname,
                    accessDeniedMessage:
                        "บัญชีนี้ไม่ได้เป็นสมาชิกชุดคณะกรรมการนิเทศที่ใช้งานอยู่",
                }}
            />
        );
    }

    return children;
}
