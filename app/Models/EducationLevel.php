<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EducationLevel extends Model
{
    use HasFactory;

    protected $fillable = [
        'name_th',
        'short_name_th',
        'name_en',
        'short_name_en',
        'sort_order',
        'is_active',
        'description',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function programs()
    {
        return $this->hasMany(Program::class);
    }

    public function studentGroups()
    {
        return $this->hasMany(StudentGroup::class);
    }

    // public function students()
    // {
    //     return $this->hasMany(Student::class);
    // }
}
