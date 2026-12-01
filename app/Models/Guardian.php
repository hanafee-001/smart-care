<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Guardian extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'citizen_id',
        'name_prefix_id',
        'custom_prefix',
        'first_name',
        'last_name',
        'phone',
        'email',
        'line_id',
        'occupation',
        'address',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    protected $appends = [
        'full_name',
        'prefix_display',
    ];

    public function namePrefix()
    {
        return $this->belongsTo(NamePrefix::class);
    }

    public function getPrefixDisplayAttribute()
    {
        if ($this->custom_prefix) {
            return $this->custom_prefix;
        }

        return $this->namePrefix?->short_name_th
            ?? $this->namePrefix?->name_th
            ?? '';
    }

    public function getFullNameAttribute()
    {
        return trim("{$this->prefix_display}{$this->first_name} {$this->last_name}");
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function students()
    {
        return $this->belongsToMany(Student::class, 'guardian_student')
            ->withPivot([
                'relationship',
                'is_primary',
                'can_receive_notification',
            ])
            ->withTimestamps();
    }
}
