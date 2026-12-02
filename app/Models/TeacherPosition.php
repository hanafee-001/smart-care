<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeacherPosition extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name_th',
        'employment_group',
        'uses_rank',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'uses_rank' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function teachers()
    {
        return $this->hasMany(Teacher::class);
    }
}
