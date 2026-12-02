<?php

namespace App\Notifications;

use App\Models\NotificationMessage;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class SmartCareDatabaseNotification extends Notification
{
    use Queueable;

    public function __construct(
        protected NotificationMessage $message
    ) {
        
    }

    public function via($notifiable): array
    {
        return ['database'];
    }

    public function toDatabase($notifiable): array
    {
        $type = $this->message->type;

        return [
            'notification_message_id' => $this->message->id,
            'notification_type_id' => $this->message->notification_type_id,
            'notification_type_code' => $type?->code,
            'notification_type_name' => $type?->name_th,

            'trigger_source' => $this->message->trigger_source,
            'title' => $this->message->title,
            'body' => $this->message->body,
            'link_url' => $this->message->link_url,
            'priority' => $this->message->priority,

            'icon' => $type?->icon,
            'color' => $type?->color,

            'sent_at' => optional($this->message->sent_at)->toDateTimeString(),
        ];
    }
}
