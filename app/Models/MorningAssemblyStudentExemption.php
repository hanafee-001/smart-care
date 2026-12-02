<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MorningAssemblyStudentExemption extends Model
{
    use HasFactory;

    protected $fillable = [
        'academic_term_id',
        'student_group_id',
        'student_id',
        'exempt_type',
        'reason',
        'start_date',
        'end_date',
        'is_active',
        'created_by',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'is_active' => 'boolean',
    ];

    protected $appends = [
        'exempt_type_label',
    ];

    public function academicTerm()
    {
        return $this->belongsTo(AcademicTerm::class, 'academic_term_id');
    }

    public function studentGroup()
    {
        return $this->belongsTo(StudentGroup::class, 'student_group_id');
    }

    public function student()
    {
        return $this->belongsTo(Student::class, 'student_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function getExemptTypeLabelAttribute()
    {
        return match ($this->exempt_type) {
            'late_card' => 'บัตรสาย',
            'medical' => 'เหตุผลทางสุขภาพ',
            'internship' => 'ฝึกงาน',
            'special_permission' => 'อนุญาตกรณีพิเศษ',
            default => 'อื่น ๆ',
        };
    }

    public function scopeActiveForDate($query, $date)
    {
        return $query
            ->where('is_active', true)
            ->where(function ($q) use ($date) {
                $q->whereNull('start_date')
                    ->orWhereDate('start_date', '<=', $date);
            })
            ->where(function ($q) use ($date) {
                $q->whereNull('end_date')
                    ->orWhereDate('end_date', '>=', $date);
            });
    }
}
