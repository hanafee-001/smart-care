<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class NotificationMessage extends Model
{
    use HasFactory;

    protected $fillable = [
        'notification_type_id',
        'parent_message_id',
        'trigger_source',
        'title',
        'body',
        'link_url',
        'priority',
        'sender_user_id',
        'target_type',
        'target_payload',
        'channels',
        'scheduled_at',
        'sent_at',
        'status',
    ];

    protected $casts = [
        'target_payload' => 'array',
        'channels' => 'array',
        'scheduled_at' => 'datetime',
        'sent_at' => 'datetime',
    ];

    public function type()
    {
        return $this->belongsTo(NotificationType::class, 'notification_type_id');
    }

    public function parentMessage()
    {
        return $this->belongsTo(NotificationMessage::class, 'parent_message_id');
    }

    public function sender()
    {
        return $this->belongsTo(User::class, 'sender_user_id');
    }
}
