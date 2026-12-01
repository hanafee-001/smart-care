<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class NotificationType extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name_th',
        'name_en',
        'description',
        'push_title_template',
        'push_body_template',
        'icon',
        'color',
        'default_channels',
        'is_push_enabled',
        'is_active',
        'sort_order',
    ];

    protected $casts = [
        'default_channels' => 'array',
        'is_push_enabled' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function messages()
    {
        return $this->hasMany(NotificationMessage::class);
    }

    public function rules()
    {
        return $this->hasMany(NotificationRule::class);
    }
}
