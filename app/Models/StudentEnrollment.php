<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StudentEnrollment extends Model
{
    use HasFactory;

    protected $fillable = [
        'academic_term_id',
        'student_id',
        'student_group_id',
        'subject_id',
        'class_schedule_id',
        'enrollment_type_id',
        'enrollment_status_id',
        'enrolled_at',
        'dropped_at',
        'remark',
    ];

    protected $casts = [
        'enrolled_at' => 'datetime',
        'dropped_at' => 'datetime',
    ];

    protected $appends = [
        'enrollment_type_name',
        'enrollment_status_name',
        'enrollment_status_color',
    ];

    /*
    |--------------------------------------------------------------------------
    | Relations
    |--------------------------------------------------------------------------
    */

    public function academicTerm()
    {
        return $this->belongsTo(AcademicTerm::class);
    }

    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    public function studentGroup()
    {
        return $this->belongsTo(StudentGroup::class);
    }

    public function subject()
    {
        return $this->belongsTo(Subject::class);
    }

    public function classSchedule()
    {
        return $this->belongsTo(ClassSchedule::class);
    }

    public function enrollmentType()
    {
        return $this->belongsTo(EnrollmentType::class);
    }

    public function enrollmentStatus()
    {
        return $this->belongsTo(EnrollmentStatus::class);
    }

    /*
    |--------------------------------------------------------------------------
    | Accessors
    |--------------------------------------------------------------------------
    */

    public function getEnrollmentTypeNameAttribute()
    {
        return $this->enrollmentType?->name_th;
    }

    public function getEnrollmentStatusNameAttribute()
    {
        return $this->enrollmentStatus?->name_th;
    }

    public function getEnrollmentStatusColorAttribute()
    {
        return $this->enrollmentStatus?->color;
    }
}
