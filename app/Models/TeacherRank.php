<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeacherRank extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'rank_name',
        'academic_standing',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function teachers()
    {
        return $this->hasMany(Teacher::class);
    }
}
