<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AcademicTerm extends Model
{
    use HasFactory;

    protected $fillable = [
        'academic_year_id',
        'term',
        'start_date',
        'end_date',
        'is_current',
        'is_active',
        'period_start_time',
        'period_duration_minutes',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'period_duration_minutes' => 'integer',
        'is_current' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function academicYear()
    {
        return $this->belongsTo(AcademicYear::class);
    }

    /*
    |--------------------------------------------------------------------------
    | Accessors
    |--------------------------------------------------------------------------
    */

    public function getDisplayNameAttribute()
    {
        return ($this->academicYear?->name_th ?? '-') . '/' . $this->term;
    }

    public function enrollments()
    {
        return $this->hasMany(StudentEnrollment::class);
    }

    public function calendarEvents()
    {
        return $this->hasMany(AcademicCalendarEvent::class, 'academic_term_id');
    }

    public function morningAssemblySessions()
    {
        return $this->hasMany(MorningAssemblySession::class, 'academic_term_id');
    }

    public function morningAssemblyGroupSettings()
    {
        return $this->hasMany(MorningAssemblyGroupSetting::class, 'academic_term_id');
    }

    public function teachingSupervisionCycles()
    {
        return $this->hasMany(TeachingSupervisionCycle::class, 'academic_term_id');
    }
}
