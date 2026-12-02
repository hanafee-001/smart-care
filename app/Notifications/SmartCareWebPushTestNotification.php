<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

class SmartCareWebPushTestNotification extends Notification
{
    use Queueable;

    public function __construct(
        protected string $title = 'ทดสอบ Push Notification',
        protected string $body = 'Smart Care ส่ง Push Notification ได้แล้ว',
        protected string $url = '/notifications?status=unread'
    ) {
    }

    public function via($notifiable): array
    {
        return [WebPushChannel::class];
    }

    public function toWebPush($notifiable, $notification): WebPushMessage
    {
        return (new WebPushMessage)
            ->title($this->title)
            ->icon('/app-icons/icon-192x192.png')
            ->badge('/noti-badge/badge96iblack.png')
            ->body($this->body)
            ->tag('smart-care-test-push')
            ->data([
                'url' => $this->url,
            ]);
    }
}
