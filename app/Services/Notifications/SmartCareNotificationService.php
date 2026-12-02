<?php

namespace App\Services\Notifications;

use App\Models\NotificationMessage;
use App\Models\NotificationRule;
use App\Models\NotificationType;
use App\Models\User;
use App\Notifications\SmartCareDatabaseNotification;
use App\Notifications\SmartCareWebPushNotification;
use Illuminate\Support\Facades\DB;

class SmartCareNotificationService
{
    public function sendToUsers(array $data, iterable $users): NotificationMessage
    {
        return DB::transaction(function () use ($data, $users) {
            $type = null;

            if (!empty($data['notification_type_code'])) {
                $type = NotificationType::query()
                    ->where('code', $data['notification_type_code'])
                    ->where('is_active', true)
                    ->first();
            }

            $channels = $this->normalizeChannels($data['channels'] ?? ['database']);

            $message = NotificationMessage::create([
                'notification_type_id' => $type?->id,
                'parent_message_id' => $data['parent_message_id'] ?? null,
                'trigger_source' => $data['trigger_source'] ?? 'system',
                'title' => $data['title'],
                'body' => $data['body'] ?? null,
                'link_url' => $data['link_url'] ?? null,
                'priority' => $data['priority'] ?? 'normal',
                'sender_user_id' => $data['sender_user_id'] ?? null,
                'target_type' => $data['target_type'] ?? null,
                'target_payload' => $data['target_payload'] ?? null,
                'channels' => $channels,
                'scheduled_at' => $data['scheduled_at'] ?? null,
                'sent_at' => now(),
                'status' => 'sent',
            ]);

            $message->load('type');

            $this->notifyUsers($message, $users);

            return $message;
        });
    }

    public function sendToUserIds(array $data, array $userIds): NotificationMessage
    {
        $users = User::query()
            ->whereIn('id', $userIds)
            ->get();

        return $this->sendToUsers($data, $users);
    }

    public function sendToRole(array $data, string $roleName): NotificationMessage
    {
        $users = User::query()
            ->role($roleName)
            ->get();

        return $this->sendToUsers($data, $users);
    }

    public function sendSystemAnnouncementToUsers(
        iterable $users,
        string $title,
        ?string $body = null,
        ?string $linkUrl = null,
        ?int $senderUserId = null,
        string $triggerSource = 'system',
        array $channels = ['database']
    ): NotificationMessage {
        return $this->sendToUsers([
            'notification_type_code' => 'system.announcement',
            'trigger_source' => $triggerSource,
            'title' => $title,
            'body' => $body,
            'link_url' => $linkUrl,
            'priority' => 'normal',
            'sender_user_id' => $senderUserId,
            'target_type' => 'custom_users',
            'channels' => $channels,
        ], $users);
    }

    public function sendSystemAnnouncementToUserIds(
        array $userIds,
        string $title,
        ?string $body = null,
        ?string $linkUrl = null,
        ?int $senderUserId = null,
        string $triggerSource = 'system',
        array $channels = ['database']
    ): NotificationMessage {
        $users = User::query()
            ->whereIn('id', $userIds)
            ->get();

        return $this->sendSystemAnnouncementToUsers(
            users: $users,
            title: $title,
            body: $body,
            linkUrl: $linkUrl,
            senderUserId: $senderUserId,
            triggerSource: $triggerSource,
            channels: $channels
        );
    }

    public function sendAttendanceAbsentWarningToAdvisors(
        iterable $users,
        string $title,
        ?string $body = null,
        ?string $linkUrl = null,
        array $targetPayload = [],
        ?int $senderUserId = null,
        string $triggerSource = 'automatic',
        array $channels = ['database']
    ): NotificationMessage {
        return $this->sendToUsers([
            'notification_type_code' => 'attendance.absent.warning',
            'trigger_source' => $triggerSource,
            'title' => $title,
            'body' => $body,
            'link_url' => $linkUrl,
            'priority' => 'high',
            'sender_user_id' => $senderUserId,
            'target_type' => 'advisor_teacher',
            'target_payload' => $targetPayload,
            'channels' => $channels,
        ], $users);
    }

    public function sendAttendanceNotSubmittedReminderToTeacher(
        User $teacherUser,
        string $title,
        ?string $body = null,
        ?string $linkUrl = null,
        array $targetPayload = [],
        string $triggerSource = 'scheduled',
        array $channels = ['database']
    ): NotificationMessage {
        return $this->sendToUsers([
            'notification_type_code' => 'attendance.session.not_submitted',
            'trigger_source' => $triggerSource,
            'title' => $title,
            'body' => $body,
            'link_url' => $linkUrl,
            'priority' => 'normal',
            'sender_user_id' => null,
            'target_type' => 'teacher',
            'target_payload' => $targetPayload,
            'channels' => $channels,
        ], collect([$teacherUser]));
    }

    public function isRuleEnabled(
        string $notificationTypeCode,
        ?string $recipientRole = null,
        string $channel = 'database',
        ?string $timingType = null
    ): bool {
        $type = NotificationType::query()
            ->where('code', $notificationTypeCode)
            ->where('is_active', true)
            ->first();

        if (!$type) {
            return false;
        }

        $query = NotificationRule::query()
            ->where('notification_type_id', $type->id)
            ->where('channel', $channel)
            ->where('is_enabled', true);

        if (!is_null($recipientRole)) {
            $query->where('recipient_role', $recipientRole);
        }

        if (!is_null($timingType)) {
            $query->where('timing_type', $timingType);
        }

        return $query->exists();
    }

    protected function notifyUsers(NotificationMessage $message, iterable $users): void
    {
        $channels = $this->normalizeChannels($message->channels ?: ['database']);

        collect($users)
            ->filter()
            ->unique('id')
            ->each(function (User $user) use ($message, $channels) {
                if (in_array('database', $channels, true)) {
                    $user->notify(new SmartCareDatabaseNotification($message));
                }

                if (in_array('webpush', $channels, true)) {
                    $user->notify(new SmartCareWebPushNotification($message));
                }
            });
    }

    protected function normalizeChannels(array|string|null $channels): array
    {
        if (is_null($channels)) {
            return ['database'];
        }

        if (is_string($channels)) {
            $channels = [$channels];
        }

        return collect($channels)
            ->filter()
            ->map(fn($channel) => strtolower(trim((string) $channel)))
            ->filter(fn($channel) => in_array($channel, ['database', 'webpush'], true))
            ->unique()
            ->values()
            ->all() ?: ['database'];
    }
}
