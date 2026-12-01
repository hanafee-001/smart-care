<?php

namespace App\Notifications;

use App\Models\NotificationMessage;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

class SmartCareWebPushNotification extends Notification
{
    use Queueable;

    public function __construct(
        protected NotificationMessage $message
    ) {
    }

    public function via($notifiable): array
    {
        return [WebPushChannel::class];
    }

    public function toWebPush($notifiable, $notification): WebPushMessage
    {
        $type = $this->message->type;

        $url = $this->message->link_url ?: '/notifications?status=unread';

        return (new WebPushMessage)
            ->title($this->message->title ?: 'Smart Care')
            ->icon('/app-icons/icon-192x192.png')
            ->body($this->message->body ?: 'คุณมีการแจ้งเตือนใหม่')
            ->tag('smart-care-message-' . $this->message->id)
            ->data([
                'url' => $url,
                'notification_message_id' => $this->message->id,
                'notification_type_code' => $type?->code,
                'priority' => $this->message->priority,
            ]);
    }
}
