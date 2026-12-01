import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import PushNotificationToggle from "../../components/user/PushNotificationToggle";

const allowedStatuses = ["unread", "read", "all"];

function getStatusFromUrl(search) {
    const params = new URLSearchParams(search);
    const status = params.get("status");

    return allowedStatuses.includes(status) ? status : "unread";
}

export default function NotificationsIndex() {
    const location = useLocation();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [notifications, setNotifications] = useState([]);
    const [meta, setMeta] = useState(null);
    const [status, setStatus] = useState(() => getStatusFromUrl(location.search));
    const [unreadCount, setUnreadCount] = useState(0);

    async function loadNotifications(page = 1, nextStatus = status) {
        try {
            setLoading(true);

            const params = {
                page,
                per_page: 15,
            };

            if (nextStatus !== "all") {
                params.status = nextStatus;
            }

            const response = await window.axios.get("/api/notifications", {
                params,
            });

            setNotifications(response.data.data || []);
            setMeta(response.data.meta || null);
            setUnreadCount(response.data.unread_count || 0);
        } catch (error) {
            console.warn("Load notifications failed:", error);
        } finally {
            setLoading(false);
        }
    }

    async function markAsRead(notification) {
        if (!notification || notification.is_read) {
            return;
        }

        try {
            const response = await window.axios.post(
                `/api/notifications/${notification.id}/read`
            );

            setUnreadCount(response.data.unread_count || 0);
            setNotifications((items) =>
                items.map((item) =>
                    item.id === notification.id
                        ? {
                              ...item,
                              is_read: true,
                              read_at: response.data.data?.read_at,
                          }
                        : item
                )
            );
        } catch (error) {
            console.warn("Mark notification as read failed:", error);
        }
    }

    async function markAllAsRead() {
        try {
            await window.axios.post("/api/notifications/read-all");

            setUnreadCount(0);
            setNotifications((items) =>
                items.map((item) => ({
                    ...item,
                    is_read: true,
                }))
            );
        } catch (error) {
            console.warn("Mark all notifications as read failed:", error);
        }
    }

    function changeStatus(nextStatus) {
        navigate(`/notifications?status=${nextStatus}`, { replace: true });
    }

    useEffect(() => {
        const nextStatus = getStatusFromUrl(location.search);

        setStatus(nextStatus);
        loadNotifications(1, nextStatus);
    }, [location.search]);

    return (
        <div className="space-y-5">
            <PushNotificationToggle variant="card" />

            <div className="overflow-hidden rounded-[2rem] border border-white/70 bg-white/90 shadow-xl shadow-violet-950/10 backdrop-blur-xl">
                <div className="flex flex-col gap-4 border-b border-violet-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                            <Bell size={24} />
                        </div>

                        <div>
                            <h2 className="text-xl font-black text-slate-800">
                                การแจ้งเตือน
                            </h2>
                            <p className="text-sm font-medium text-slate-500">
                                {status === "unread"
                                    ? `รายการที่ยังไม่อ่าน ${unreadCount} รายการ`
                                    : `ยังไม่อ่าน ${unreadCount} รายการ`}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={markAllAsRead}
                        disabled={unreadCount === 0}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-600 px-4 py-2.5 text-sm font-black text-white shadow-lg shadow-violet-900/20 transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <CheckCheck size={18} />
                        อ่านทั้งหมด
                    </button>
                </div>

                <div className="flex gap-2 overflow-x-auto px-5 py-4">
                    {[
                        { value: "unread", label: "ยังไม่อ่าน" },
                        { value: "read", label: "อ่านแล้ว" },
                        { value: "all", label: "ทั้งหมด" },
                    ].map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            onClick={() => changeStatus(item.value)}
                            className={`whitespace-nowrap rounded-2xl px-4 py-2 text-sm font-black transition ${
                                status === item.value
                                    ? "bg-violet-600 text-white shadow-lg shadow-violet-900/20"
                                    : "bg-violet-50 text-violet-700 hover:bg-violet-100"
                            }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                <div>
                    {loading && (
                        <div className="flex items-center justify-center gap-2 px-5 py-12 text-sm font-semibold text-slate-400">
                            <Loader2 size={20} className="animate-spin" />
                            กำลังโหลดการแจ้งเตือน
                        </div>
                    )}

                    {!loading && notifications.length === 0 && (
                        <div className="px-5 py-12 text-center">
                            <p className="text-base font-black text-slate-500">
                                {status === "unread"
                                    ? "ไม่มีการแจ้งเตือนที่ยังไม่อ่าน"
                                    : status === "read"
                                    ? "ยังไม่มีรายการที่อ่านแล้ว"
                                    : "ยังไม่มีการแจ้งเตือน"}
                            </p>

                            <p className="mt-1 text-sm text-slate-400">
                                {status === "unread"
                                    ? "รายการที่อ่านแล้วสามารถดูได้ที่แท็บ “ทั้งหมด”"
                                    : status === "read"
                                    ? "เมื่อกดอ่านการแจ้งเตือนแล้ว รายการจะแสดงที่นี่"
                                    : "ถ้าระบบเงียบ แปลว่ายังไม่มีเรื่องให้ตาม ถือว่าดีครับ"}
                            </p>
                        </div>
                    )}

                    {!loading &&
                        notifications.map((notification) => {
                            const card = (
                                <div
                                    className={`border-t border-slate-100 px-5 py-4 transition hover:bg-violet-50/60 ${
                                        notification.is_read
                                            ? "bg-white"
                                            : "bg-violet-50/70"
                                    }`}
                                >
                                    <div className="flex items-start gap-4">
                                        <span
                                            className={`mt-2 h-3 w-3 shrink-0 rounded-full ${
                                                notification.is_read
                                                    ? "bg-slate-200"
                                                    : "bg-rose-500"
                                            }`}
                                        />

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                                <h3 className="text-base font-black text-slate-800">
                                                    {notification.title}
                                                </h3>

                                                <span className="text-xs font-bold text-slate-400">
                                                    {notification.created_at_th || "-"}
                                                </span>
                                            </div>

                                            {notification.body && (
                                                <p className="mt-2 text-sm leading-6 text-slate-600">
                                                    {notification.body}
                                                </p>
                                            )}

                                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                                {notification.notification_type_name && (
                                                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
                                                        {notification.notification_type_name}
                                                    </span>
                                                )}

                                                <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700">
                                                    {notification.is_read
                                                        ? "อ่านแล้ว"
                                                        : "ยังไม่อ่าน"}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );

                            if (notification.link_url) {
                                return (
                                    <a
                                        key={notification.id}
                                        href={notification.link_url}
                                        onClick={() => markAsRead(notification)}
                                        className="block"
                                    >
                                        {card}
                                    </a>
                                );
                            }

                            return (
                                <button
                                    key={notification.id}
                                    type="button"
                                    onClick={() => markAsRead(notification)}
                                    className="block w-full text-left"
                                >
                                    {card}
                                </button>
                            );
                        })}
                </div>

                {meta && meta.last_page > 1 && (
                    <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
                        <button
                            type="button"
                            disabled={meta.current_page <= 1}
                            onClick={() => loadNotifications(meta.current_page - 1)}
                            className="rounded-2xl bg-slate-100 px-4 py-2 text-sm font-black text-slate-600 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            ก่อนหน้า
                        </button>

                        <span className="text-sm font-bold text-slate-400">
                            หน้า {meta.current_page} / {meta.last_page}
                        </span>

                        <button
                            type="button"
                            disabled={meta.current_page >= meta.last_page}
                            onClick={() => loadNotifications(meta.current_page + 1)}
                            className="rounded-2xl bg-slate-100 px-4 py-2 text-sm font-black text-slate-600 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            ถัดไป
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
