<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeachingSupervisionFormSection extends Model
{
    use HasFactory;

    protected $fillable = [
        'cycle_id',
        'title',
        'description',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'sort_order' => 'integer',
        'is_active' => 'boolean',
    ];

    public function cycle()
    {
        return $this->belongsTo(TeachingSupervisionCycle::class, 'cycle_id');
    }

    public function items()
    {
        return $this->hasMany(TeachingSupervisionFormItem::class, 'section_id')
            ->orderBy('sort_order');
    }
}
