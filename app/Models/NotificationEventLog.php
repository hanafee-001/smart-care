<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class NotificationEventLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'notification_message_id',
        'parent_message_id',
        'notification_type_code',
        'rule_code',
        'event_key',
        'send_key',
        'trigger_source',
        'dedupe_strategy',
        'event_date',
        'source_type',
        'source_id',
        'academic_term_id',
        'class_schedule_id',
        'student_group_id',
        'student_id',
        'teacher_id',
        'subject_id',
        'sent_at',
        'payload',
    ];

    protected $casts = [
        'event_date' => 'date',
        'sent_at' => 'datetime',
        'payload' => 'array',
    ];

    public function notificationMessage()
    {
        return $this->belongsTo(NotificationMessage::class, 'notification_message_id');
    }

    public function parentMessage()
    {
        return $this->belongsTo(NotificationMessage::class, 'parent_message_id');
    }

    public function academicTerm()
    {
        return $this->belongsTo(AcademicTerm::class);
    }

    public function classSchedule()
    {
        return $this->belongsTo(ClassSchedule::class);
    }

    public function studentGroup()
    {
        return $this->belongsTo(StudentGroup::class);
    }

    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    public function teacher()
    {
        return $this->belongsTo(Teacher::class);
    }

    public function subject()
    {
        return $this->belongsTo(Subject::class);
    }
}
