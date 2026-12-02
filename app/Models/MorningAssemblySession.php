<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MorningAssemblySession extends Model
{
    use HasFactory;

    protected $fillable = [
        'academic_term_id',
        'student_group_id',
        'session_date',
        'week_no',
        'status',
        'submitted_at',
        'locked_at',
        'created_by',
        'updated_by',
        'remark',
    ];

    protected $casts = [
        'session_date' => 'date',
        'submitted_at' => 'datetime',
        'locked_at' => 'datetime',
    ];

    protected $appends = [
        'status_label',
        'is_submitted',
        'is_locked',
        'is_cancelled',
    ];

    public function academicTerm()
    {
        return $this->belongsTo(AcademicTerm::class, 'academic_term_id');
    }

    public function studentGroup()
    {
        return $this->belongsTo(StudentGroup::class, 'student_group_id');
    }

    public function records()
    {
        return $this->hasMany(MorningAssemblyRecord::class, 'morning_assembly_session_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updater()
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function getStatusLabelAttribute()
    {
        return match ($this->status) {
            'draft' => 'บันทึกร่าง',
            'submitted' => 'ส่งผลแล้ว',
            'locked' => 'ล็อกแล้ว',
            'cancelled' => 'งดเช็ค',
            default => 'ไม่ทราบสถานะ',
        };
    }

    public function getIsSubmittedAttribute()
    {
        return $this->status === 'submitted';
    }

    public function getIsLockedAttribute()
    {
        return $this->status === 'locked';
    }

    public function getIsCancelledAttribute()
    {
        return $this->status === 'cancelled';
    }
}
