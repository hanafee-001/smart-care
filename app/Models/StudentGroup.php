<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StudentGroup extends Model
{
    use HasFactory;
    protected $fillable = [
        'group_code',
        'department_id',
        'education_level_id',
        'program_id',
        'entry_academic_year_id',
        'room',
        'status',
        'is_active',
        'description',
    ];

    protected $appends = [
        'name_th',
        'short_name_th',
        'name_en',
        'short_name_en',
        'year_level',
        'status_label',
    ];

    protected $casts = [
        'room' => 'integer',
        'is_active' => 'boolean',
    ];

    public function students()
    {
        return $this->hasMany(Student::class);
    }

    public function department()
    {
        return $this->belongsTo(Department::class);
    }

    public function educationLevel()
    {
        return $this->belongsTo(EducationLevel::class);
    }

    public function program()
    {
        return $this->belongsTo(Program::class);
    }

    public function entryAcademicYear()
    {
        return $this->belongsTo(AcademicYear::class, 'entry_academic_year_id');
    }

    public function advisors()
    {
        return $this->belongsToMany(Teacher::class, 'student_group_advisors')
            ->withPivot('is_primary')
            ->withTimestamps();
    }

    public function getYearLevelAttribute()
    {
        if (!$this->entryAcademicYear) {
            return null;
        }

        $currentYear = now()->year + 543;
        $entryYear = (int) $this->entryAcademicYear->name_th;

        return max(1, ($currentYear - $entryYear) + 1);
    }

    public function getNameThAttribute()
    {
        return trim(
            ($this->educationLevel?->short_name_th ?? '') .
                $this->year_level . '/' . $this->room . ' ' .
                ($this->program?->name_th ?? '')
        );
    }

    public function getShortNameThAttribute()
    {
        return trim(
            ($this->educationLevel?->short_name_th ?? '') .
                $this->year_level . '/' . $this->room . ' ' .
                ($this->program?->short_name_th ?? '')
        );
    }

    public function getNameEnAttribute()
    {
        return trim(
            ($this->educationLevel?->short_name_en ?? '') .
                ' ' . $this->year_level . '/' . $this->room . ' ' .
                ($this->program?->name_en ?? '')
        );
    }

    public function getShortNameEnAttribute()
    {
        return trim(
            ($this->educationLevel?->short_name_en ?? '') .
                ' ' . $this->year_level . '/' . $this->room . ' ' .
                ($this->program?->short_name_en ?? '')
        );
    }

    public function getStatusLabelAttribute()
    {
        return match ($this->status) {
            'studying' => 'กำลังเรียน',
            'graduated' => 'สำเร็จการศึกษา',
            'inactive' => 'ปิดใช้งาน',
            default => 'ไม่ระบุ',
        };
    }

    public function classSchedules()
    {
        return $this->belongsToMany(
            ClassSchedule::class,
            'class_schedule_student_groups'
        )->withTimestamps();
    }

    public function scheduleGroups()
    {
        return $this->hasMany(ClassScheduleStudentGroup::class);
    }

    public function enrollments()
    {
        return $this->hasMany(StudentEnrollment::class);
    }

    public function morningAssemblyGroupSettings()
    {
        return $this->hasMany(MorningAssemblyGroupSetting::class, 'student_group_id');
    }

    public function morningAssemblySessions()
    {
        return $this->hasMany(MorningAssemblySession::class, 'student_group_id');
    }

    public function morningAssemblyStudentExemptions()
    {
        return $this->hasMany(MorningAssemblyStudentExemption::class, 'student_group_id');
    }
}
