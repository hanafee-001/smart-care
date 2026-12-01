<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AcademicCalendarEvent extends Model
{
    use HasFactory;

    protected $fillable = [
        'academic_term_id',
        'event_date',
        'event_type',
        'title',
        'description',
        'is_school_day',
        'affects_class_attendance',
        'affects_morning_assembly',
        'is_active',
        'created_by',
    ];

    protected $casts = [
        'event_date' => 'date',
        'is_school_day' => 'boolean',
        'affects_class_attendance' => 'boolean',
        'affects_morning_assembly' => 'boolean',
        'is_active' => 'boolean',
    ];

    protected $appends = [
        'event_type_label',
    ];

    public function academicTerm()
    {
        return $this->belongsTo(AcademicTerm::class, 'academic_term_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function getEventTypeLabelAttribute()
    {
        return match ($this->event_type) {
            'holiday' => 'วันหยุด',
            'makeup_day' => 'วันเรียนชดเชย',
            'exam' => 'วันสอบ',
            'activity' => 'กิจกรรม',
            'assembly_cancel' => 'งดเข้าแถว',
            'class_cancel' => 'งดเรียน',
            default => 'อื่น ๆ',
        };
    }
}
