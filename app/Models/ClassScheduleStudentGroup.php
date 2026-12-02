<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClassScheduleStudentGroup extends Model
{
    use HasFactory;

    protected $table = 'class_schedule_student_groups';

    protected $fillable = [
        'class_schedule_id',
        'student_group_id',
    ];

    public function classSchedule()
    {
        return $this->belongsTo(ClassSchedule::class);
    }

    public function studentGroup()
    {
        return $this->belongsTo(StudentGroup::class);
    }

    public function teachingSupervisionSubmissions()
    {
        return $this->hasMany(
            TeachingSupervisionSubmission::class,
            'class_schedule_student_group_id'
        );
    }
}
