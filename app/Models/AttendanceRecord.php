<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AttendanceRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'attendance_session_id',
        'student_id',
        'attendance_status',
        'checkin_time',
        'remark',
    ];

    protected $appends = [
        'status_label',
    ];

    public function session()
    {
        return $this->belongsTo(AttendanceSession::class, 'attendance_session_id');
    }

    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    public function getStatusLabelAttribute()
    {
        return match ($this->attendance_status) {
            'present' => 'มา',
            'late' => 'มาสาย',
            'personal_leave' => 'ลากิจ',
            'sick_leave' => 'ลาป่วย',
            'absent' => 'ขาด',
            default => 'ไม่ระบุ',
        };
    }
}
