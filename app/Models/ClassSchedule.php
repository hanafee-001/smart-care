<?php

namespace App\Models;

use App\Support\SchoolPeriodTime;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClassSchedule extends Model
{
    use HasFactory;

    protected $fillable = [
        'academic_term_id',
        'subject_id',
        'teacher_id',
        'day_of_week',
        'period_start',
        'period_end',
        'start_time',
        'end_time',
        'room',
        'status',
        'is_active',
        'description',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    protected $appends = [
        'day_label',
        'period_label',
        'period_count',
        'time_start_label',
        'time_end_label',
        'time_label',
        'status_label',
        'period_time_label',
        'start_time',
        'end_time',
    ];

    public function academicTerm()
    {
        return $this->belongsTo(AcademicTerm::class);
    }

    // public function studentGroup()
    // {
    //     return $this->belongsTo(StudentGroup::class);
    // }

    public function subject()
    {
        return $this->belongsTo(Subject::class);
    }

    public function teacher()
    {
        return $this->belongsTo(Teacher::class);
    }

    public function getDayLabelAttribute()
    {
        return match ((int) $this->day_of_week) {
            1 => 'จันทร์',
            2 => 'อังคาร',
            3 => 'พุธ',
            4 => 'พฤหัสบดี',
            5 => 'ศุกร์',
            6 => 'เสาร์',
            7 => 'อาทิตย์',
            default => '-',
        };
    }

    public function getPeriodLabelAttribute()
    {
        return "คาบ {$this->period_start}-{$this->period_end}";
    }

    public function getPeriodCountAttribute()
    {
        return ((int) $this->period_end - (int) $this->period_start) + 1;
    }

    public function getStatusLabelAttribute()
    {
        return match ($this->status) {
            'active' => 'ใช้งาน',
            'inactive' => 'ปิดใช้งาน',
            default => 'ไม่ระบุ',
        };
    }

    public function getTimeStartLabelAttribute()
    {
        if (!$this->period_start) {
            return null;
        }

        return SchoolPeriodTime::periodStartTime((int) $this->period_start, $this->academicTerm);
    }

    public function getTimeEndLabelAttribute()
    {
        if (!$this->period_end) {
            return null;
        }

        return SchoolPeriodTime::periodEndTime((int) $this->period_end, $this->academicTerm);
    }

    public function getTimeLabelAttribute()
    {
        if (!$this->time_start_label || !$this->time_end_label) {
            return '-';
        }

        return "{$this->time_start_label} - {$this->time_end_label}";
    }

    public function studentGroups()
    {
        return $this->belongsToMany(
            StudentGroup::class,
            'class_schedule_student_groups',
            'class_schedule_id',
            'student_group_id'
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

    public function attendanceSessions()
    {
        return $this->hasMany(AttendanceSession::class);
    }

    public function getStartTimeAttribute()
    {
        if (!$this->period_start) {
            return null;
        }

        return SchoolPeriodTime::periodStartTime((int) $this->period_start, $this->academicTerm);
    }

    public function getEndTimeAttribute()
    {
        if (!$this->period_end) {
            return null;
        }

        return SchoolPeriodTime::periodEndTime((int) $this->period_end, $this->academicTerm);
    }

    public function getPeriodTimeLabelAttribute()
    {
        if (!$this->period_start || !$this->period_end) {
            return 'ไม่ระบุเวลา';
        }

        return SchoolPeriodTime::timeLabel(
            (int) $this->period_start,
            (int) $this->period_end,
            $this->academicTerm
        ) ?: 'ไม่ระบุเวลา';
    }
}
