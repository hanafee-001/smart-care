<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Program extends Model
{
    use HasFactory;

    protected $fillable = [
        'department_id',
        'education_level_id',
        'code',
        'name_th',
        'short_name_th',
        'name_en',
        'short_name_en',
        'is_active',
        'description',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function department()
    {
        return $this->belongsTo(Department::class);
    }

    public function educationLevel()
    {
        return $this->belongsTo(EducationLevel::class);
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
