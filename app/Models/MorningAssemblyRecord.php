<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MorningAssemblyRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'morning_assembly_session_id',
        'student_id',
        'status',
        'checked_at',
        'remark',
    ];

    protected $casts = [
        'checked_at' => 'datetime',
    ];

    protected $appends = [
        'status_label',
    ];

    public function session()
    {
        return $this->belongsTo(MorningAssemblySession::class, 'morning_assembly_session_id');
    }

    public function student()
    {
        return $this->belongsTo(Student::class, 'student_id');
    }

    public function getStatusLabelAttribute()
    {
        return match ($this->status) {
            'present' => 'มา',
            'late' => 'สาย',
            'personal_leave' => 'ลากิจ',
            'sick_leave' => 'ลาป่วย',
            'absent' => 'ขาด',
            'exempted' => 'ยกเว้น',
            default => 'ยังไม่เช็ค',
        };
    }
}
