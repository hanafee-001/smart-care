<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AttendanceSession extends Model
{
    use HasFactory;

    protected $fillable = [
        'academic_term_id',
        'class_schedule_id',
        'subject_id',
        'teacher_id',
        'student_group_id',
        'session_date',
        'period_start',
        'period_end',
        'started_at',
        'ended_at',
        'submitted_at',
        'locked_at',
        'status',
        'remark',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'started_at' => 'datetime',
        'ended_at' => 'datetime',
        'submitted_at' => 'datetime',
        'locked_at' => 'datetime',
    ];

    protected $appends = [
        'can_edit',
    ];


    public function records()
    {
        return $this->hasMany(AttendanceRecord::class);
    }

    public function classSchedule()
    {
        return $this->belongsTo(ClassSchedule::class);
    }

    public function academicTerm()
    {
        return $this->belongsTo(AcademicTerm::class);
    }

    public function subject()
    {
        return $this->belongsTo(Subject::class);
    }

    public function teacher()
    {
        return $this->belongsTo(Teacher::class);
    }

    public function studentGroup()
    {
        return $this->belongsTo(StudentGroup::class);
    }

    public function getCanEditAttribute(): bool
    {
        /*
        |--------------------------------------------------------------------------
        | Temporary full backdate mode
        |--------------------------------------------------------------------------
        | ใช้ในช่วงเริ่มต้นระบบเพื่อเปิดให้ครูเติม/แก้ไขข้อมูลย้อนหลังได้ทั้งหมด
        | โดย Controller ยังคงตรวจภาคเรียน วันเรียน ตารางสอน สิทธิ์ และวันอนาคต
        */
        if (
            (bool) config(
                'smartcare.attendance.temporary_full_backdate_enabled',
                false
            )
            && in_array($this->status, ['draft', 'submitted', 'locked'], true)
        ) {
            return true;
        }

        if ($this->status === 'draft') {
            return true;
        }

        if ($this->status === 'submitted' && $this->submitted_at) {
            $editableDays = (int) config(
                'smartcare.attendance.editable_days_after_submit',
                2
            );

            return now()->lte(
                $this->submitted_at->copy()->addDays($editableDays)
            );
        }

        return false;
    }
}
