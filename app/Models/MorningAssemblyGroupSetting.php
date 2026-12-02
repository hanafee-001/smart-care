<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MorningAssemblyGroupSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'academic_term_id',
        'student_group_id',
        'is_required',
        'exempt_type',
        'note',
        'managed_by',
    ];

    protected $appends = [
        'exempt_type_label',
    ];

    protected $casts = [
        'is_required' => 'boolean',
    ];

    public function academicTerm()
    {
        return $this->belongsTo(AcademicTerm::class, 'academic_term_id');
    }

    public function studentGroup()
    {
        return $this->belongsTo(StudentGroup::class, 'student_group_id');
    }

    public function manager()
    {
        return $this->belongsTo(User::class, 'managed_by');
    }
    public function getExemptTypeLabelAttribute()
    {
        return match ($this->exempt_type) {
            'professional_training' => 'ฝึกประสบการณ์วิชาชีพ',
            'long_activity' => 'กิจกรรมระยะยาว',
            'other' => 'อื่น ๆ',
            default => null,
        };
    }
}
