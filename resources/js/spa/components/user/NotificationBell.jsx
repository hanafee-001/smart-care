import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import PushNotificationToggle from "./PushNotificationToggle";

function notificationStatus(notification) {
    return notification?.is_read ? "read" : "unread";
}

function notificationsPageUrl(notification) {
    return `/notifications?status=${notificationStatus(notification)}`;
}

function isNotificationsPageLink(linkUrl) {
    if (!linkUrl) return true;

    try {
        const parsedUrl = new URL(linkUrl, window.location.origin);
        return parsedUrl.pathname === "/notifications";
    } catch (error) {
        return String(linkUrl).startsWith("/notifications");
    }
}

export default function NotificationBell() {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const panelRef = useRef(null);

    async function loadLatest() {
        try {
            setLoading(true);

            const response = await window.axios.get("/api/notifications/latest");

            setNotifications(response.data.data || []);
            setUnreadCount(response.data.unread_count || 0);
        } catch (error) {
            console.warn("Load notifications failed:", error);
        } finally {
            setLoading(false);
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

    async function handleNotificationClick(notification) {
        setOpen(false);

        if (isNotificationsPageLink(notification.link_url)) {
            navigate(notificationsPageUrl(notification));
            return;
        }

        await markAsRead(notification);
        window.location.href = notification.link_url;
    }

    useEffect(() => {
        loadLatest();

        const intervalId = window.setInterval(loadLatest, 60000);

        return () => window.clearInterval(intervalId);
    }, []);

    useEffect(() => {
        function handleClickOutside(event) {
            if (!panelRef.current) return;

            if (!panelRef.current.contains(event.target)) {
                setOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);

        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div ref={panelRef} className="relative">
            <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-white transition hover:bg-white/25"
                aria-label="การแจ้งเตือน"
            >
                <Bell size={22} />

                {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-black text-white shadow-lg shadow-rose-900/20 ring-2 ring-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="fixed left-0 right-0 top-24 z-[130] overflow-hidden rounded-[1.5rem] border border-white/70 bg-white shadow-2xl shadow-violet-950/20 ring-1 ring-violet-100 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-3 sm:w-[28rem] lg:w-[32rem]">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
                        <div>
                            <h3 className="text-sm font-black text-slate-800">
                                การแจ้งเตือน
                            </h3>
                            <p className="text-xs font-medium text-slate-400">
                                ยังไม่อ่าน {unreadCount} รายการ
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={markAllAsRead}
                            disabled={unreadCount === 0}
                            className="inline-flex items-center gap-1 rounded-xl bg-violet-50 px-2.5 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <CheckCheck size={14} />
                            อ่านทั้งหมด
                        </button>
                    </div>

                    <PushNotificationToggle variant="compact" />

                    <div className="max-h-[52vh] overflow-y-auto sm:max-h-96">
                        {loading && notifications.length === 0 && (
                            <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm font-semibold text-slate-400">
                                <Loader2 size={18} className="animate-spin" />
                                กำลังโหลด
                            </div>
                        )}

                        {!loading && notifications.length === 0 && (
                            <div className="px-4 py-8 text-center">
                                <p className="text-sm font-bold text-slate-500">
                                    ยังไม่มีการแจ้งเตือน
                                </p>
                                <p className="mt-1 text-xs text-slate-400">
                                    วันนี้ระบบยังเงียบอยู่ ถือว่าเป็นข่าวดี
                                </p>
                            </div>
                        )}

                        {notifications.map((notification) => {
                            const content = (
                                <div
                                    className={`border-b border-slate-100 px-4 py-3 transition hover:bg-violet-50/60 ${
                                        notification.is_read
                                            ? "bg-white"
                                            : "bg-violet-50/70"
                                    }`}
                                >
                                    <div className="flex items-start gap-3">
                                        <span
                                            className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                                                notification.is_read
                                                    ? "bg-slate-200"
                                                    : "bg-rose-500"
                                            }`}
                                        />

                                        <div className="min-w-0 flex-1">
                                            <p className="line-clamp-1 text-sm font-black text-slate-800">
                                                {notification.title}
                                            </p>

                                            {notification.body && (
                                                <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
                                                    {notification.body}
                                                </p>
                                            )}

                                            <div className="mt-2 flex items-center justify-between gap-2">
                                                <span className="text-[11px] font-semibold text-slate-400">
                                                    {notification.created_at_th || "-"}
                                                </span>

                                                {notification.notification_type_name && (
                                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                                                        {notification.notification_type_name}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );

                            return (
                                <button
                                    key={notification.id}
                                    type="button"
                                    onClick={() => handleNotificationClick(notification)}
                                    className="block w-full text-left"
                                >
                                    {content}
                                </button>
                            );
                        })}
                    </div>

                    <div className="bg-slate-50 px-4 py-3">
                        <Link
                            to="/notifications?status=unread"
                            onClick={() => setOpen(false)}
                            className="block rounded-2xl bg-white px-4 py-2.5 text-center text-sm font-black text-violet-700 shadow-sm ring-1 ring-violet-100 transition hover:bg-violet-50"
                        >
                            ดูการแจ้งเตือนทั้งหมด
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
}
