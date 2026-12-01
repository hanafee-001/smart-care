<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeachingSupervisionCycle extends Model
{
    use HasFactory;

    protected $fillable = [
        'academic_term_id',
        'name',
        'submission_start_date',
        'submission_end_date',
        'evaluation_start_date',
        'evaluation_end_date',
        'status',
        'description',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'submission_start_date' => 'date',
        'submission_end_date' => 'date',
        'evaluation_start_date' => 'date',
        'evaluation_end_date' => 'date',
    ];

    protected $appends = [
        'status_label',
    ];

    public function academicTerm()
    {
        return $this->belongsTo(AcademicTerm::class);
    }

    public function sections()
    {
        return $this->hasMany(TeachingSupervisionFormSection::class, 'cycle_id')
            ->orderBy('sort_order');
    }

    public function teams()
    {
        return $this->hasMany(TeachingSupervisionTeam::class, 'cycle_id')
            ->orderBy('sort_order');
    }

    public function assignments()
    {
        return $this->hasMany(TeachingSupervisionAssignment::class, 'cycle_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updater()
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function getStatusLabelAttribute(): string
    {
        return config(
            "smartcare.teaching_supervision.cycle_statuses.{$this->status}.label",
            'ไม่ระบุ'
        );
    }
}
