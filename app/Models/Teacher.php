<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Teacher extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'citizen_id',
        'prefix',
        'first_name',
        'last_name',
        'phone',
        'email',
        'department_id',
        'teacher_position_id',
        'teacher_rank_id',
        'position',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    protected $appends = [
        'full_name',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function department()
    {
        return $this->belongsTo(Department::class);
    }

    public function teacherPosition()
    {
        return $this->belongsTo(TeacherPosition::class);
    }

    public function teacherRank()
    {
        return $this->belongsTo(TeacherRank::class);
    }

    public function getFullNameAttribute()
    {
        return trim("{$this->prefix}{$this->first_name} {$this->last_name}");
    }

    public function advisingGroups()
    {
        return $this->belongsToMany(StudentGroup::class, 'student_group_advisors')
            ->withPivot('is_primary')
            ->withTimestamps();
    }

    public function teachingSchedules()
    {
        return $this->hasMany(ClassSchedule::class);
    }

    public function teachingSupervisionAssignments()
    {
        return $this->hasMany(TeachingSupervisionAssignment::class);
    }
}
