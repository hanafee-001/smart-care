<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;

class NotificationController extends Controller
{
    public function summary(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'unread_count' => $user->unreadNotifications()->count(),
        ]);
    }

    public function latest(Request $request)
    {
        $notifications = $request->user()
            ->notifications()
            ->latest()
            ->limit(5)
            ->get()
            ->map(fn($notification) => $this->formatNotification($notification));

        return response()->json([
            'data' => $notifications,
            'unread_count' => $request->user()->unreadNotifications()->count(),
        ]);
    }

    public function index(Request $request)
    {
        $perPage = (int) $request->input('per_page', 15);
        $perPage = max(5, min($perPage, 50));

        $query = $request->user()
            ->notifications()
            ->latest();

        if ($request->input('status') === 'unread') {
            $query->whereNull('read_at');
        }

        if ($request->input('status') === 'read') {
            $query->whereNotNull('read_at');
        }

        $notifications = $query->paginate($perPage);

        return response()->json([
            'data' => $notifications->getCollection()
                ->map(fn($notification) => $this->formatNotification($notification))
                ->values(),
            'meta' => [
                'current_page' => $notifications->currentPage(),
                'last_page' => $notifications->lastPage(),
                'per_page' => $notifications->perPage(),
                'total' => $notifications->total(),
            ],
            'unread_count' => $request->user()->unreadNotifications()->count(),
        ]);
    }

    public function show(Request $request, string $id)
    {
        $notification = $request->user()
            ->notifications()
            ->whereKey($id)
            ->firstOrFail();

        if (is_null($notification->read_at)) {
            $notification->markAsRead();
            $notification->refresh();
        }

        return response()->json([
            'data' => $this->formatNotification($notification),
            'unread_count' => $request->user()->unreadNotifications()->count(),
        ]);
    }

    public function markAsRead(Request $request, string $id)
    {
        $notification = $request->user()
            ->notifications()
            ->whereKey($id)
            ->firstOrFail();

        if (is_null($notification->read_at)) {
            $notification->markAsRead();
            $notification->refresh();
        }

        return response()->json([
            'message' => 'อ่านการแจ้งเตือนแล้ว',
            'data' => $this->formatNotification($notification),
            'unread_count' => $request->user()->unreadNotifications()->count(),
        ]);
    }

    public function markAllAsRead(Request $request)
    {
        $request->user()
            ->unreadNotifications()
            ->update(['read_at' => now()]);

        return response()->json([
            'message' => 'อ่านการแจ้งเตือนทั้งหมดแล้ว',
            'unread_count' => 0,
        ]);
    }

    protected function formatNotification(DatabaseNotification $notification): array
    {
        $data = $notification->data ?? [];

        return [
            'id' => $notification->id,
            'notification_message_id' => $data['notification_message_id'] ?? null,
            'notification_type_id' => $data['notification_type_id'] ?? null,
            'notification_type_code' => $data['notification_type_code'] ?? null,
            'notification_type_name' => $data['notification_type_name'] ?? null,
            'trigger_source' => $data['trigger_source'] ?? null,

            'title' => $data['title'] ?? 'การแจ้งเตือน',
            'body' => $data['body'] ?? null,
            'link_url' => $data['link_url'] ?? null,
            'priority' => $data['priority'] ?? 'normal',
            'icon' => $data['icon'] ?? null,
            'color' => $data['color'] ?? null,

            'is_read' => !is_null($notification->read_at),
            'read_at' => optional($notification->read_at)->toDateTimeString(),
            'created_at' => optional($notification->created_at)->toDateTimeString(),
            'created_at_th' => optional($notification->created_at)
                ? $notification->created_at->timezone('Asia/Bangkok')->format('d/m/Y H:i')
                : null,
        ];
    }
}
