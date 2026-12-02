<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Executive extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'executive_division_id',
        'executive_position_id',
        'citizen_id',
        'prefix',
        'first_name',
        'last_name',
        'phone',
        'email',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    protected $appends = [
        'full_name',
    ];

    public function getFullNameAttribute()
    {
        return trim("{$this->prefix}{$this->first_name} {$this->last_name}");
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function division()
    {
        return $this->belongsTo(ExecutiveDivision::class, 'executive_division_id');
    }

    public function position()
    {
        return $this->belongsTo(ExecutivePosition::class, 'executive_position_id');
    }
}
