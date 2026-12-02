<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeachingSupervisionSubmission extends Model
{
    use HasFactory;

    protected $fillable = [
        'assignment_id',
        'class_schedule_id',
        'class_schedule_student_group_id',
        'lesson_unit_no',
        'lesson_unit_title',
        'learning_outcomes',
        'teaching_methods',
        'teaching_tools',
        'additional_note',

        'lesson_plan_disk',
        'lesson_plan_path',
        'lesson_plan_original_name',
        'lesson_plan_mime_type',
        'lesson_plan_size',
        'lesson_plan_uploaded_at',

        'video_source_type',
        'video_disk',
        'video_path',
        'video_original_name',
        'video_mime_type',
        'video_size',
        'video_duration_seconds',
        'video_checksum',
        'video_uploaded_at',
        'video_url',
        'video_provider',
        'video_access_confirmed',
        'video_duration_confirmed',

        'status',
        'submitted_at',
        'returned_at',
        'returned_by',
        'returned_reason',
        'approved_by',
        'approved_at',
        'released_by',
        'released_at',
    ];

    protected $casts = [
        'lesson_plan_size' => 'integer',
        'lesson_plan_uploaded_at' => 'datetime',
        'video_size' => 'integer',
        'video_duration_seconds' => 'integer',
        'video_uploaded_at' => 'datetime',
        'video_access_confirmed' => 'boolean',
        'video_duration_confirmed' => 'boolean',
        'submitted_at' => 'datetime',
        'returned_at' => 'datetime',
        'approved_at' => 'datetime',
        'released_at' => 'datetime',
    ];

    protected $appends = [
        'status_label',
        'is_result_visible',
    ];

    public function assignment()
    {
        return $this->belongsTo(TeachingSupervisionAssignment::class, 'assignment_id');
    }

    public function classSchedule()
    {
        return $this->belongsTo(ClassSchedule::class, 'class_schedule_id');
    }

    /**
     * ความสัมพันธ์เดิม เก็บไว้ชั่วคราวเพื่อรองรับข้อมูล Phase D รุ่นแรก
     * โค้ดใหม่ให้ใช้ classSchedule() เป็นหลัก
     */
    public function scheduleGroup()
    {
        return $this->belongsTo(
            ClassScheduleStudentGroup::class,
            'class_schedule_student_group_id'
        );
    }

    public function evaluations()
    {
        return $this->hasMany(TeachingSupervisionEvaluation::class, 'submission_id');
    }

    public function uploadSessions()
    {
        return $this->hasMany(TeachingSupervisionUploadSession::class, 'submission_id');
    }

    public function returner()
    {
        return $this->belongsTo(User::class, 'returned_by');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function releaser()
    {
        return $this->belongsTo(User::class, 'released_by');
    }

    public function getStatusLabelAttribute(): string
    {
        return config(
            "smartcare.teaching_supervision.submission_statuses.{$this->status}.label",
            'ไม่ระบุ'
        );
    }

    public function getIsResultVisibleAttribute(): bool
    {
        return $this->approved_at !== null && $this->released_at !== null;
    }
}
