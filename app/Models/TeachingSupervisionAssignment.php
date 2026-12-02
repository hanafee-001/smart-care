<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeachingSupervisionAssignment extends Model
{
    use HasFactory;

    protected $fillable = [
        'cycle_id',
        'teacher_id',
        'team_id',
        'status',
        'assigned_by',
        'assigned_at',
    ];

    protected $casts = [
        'assigned_at' => 'datetime',
    ];

    protected $appends = [
        'status_label',
    ];

    public function cycle()
    {
        return $this->belongsTo(TeachingSupervisionCycle::class, 'cycle_id');
    }

    public function teacher()
    {
        return $this->belongsTo(Teacher::class);
    }

    public function team()
    {
        return $this->belongsTo(TeachingSupervisionTeam::class, 'team_id');
    }

    public function assigner()
    {
        return $this->belongsTo(User::class, 'assigned_by');
    }

    public function submission()
    {
        return $this->hasOne(TeachingSupervisionSubmission::class, 'assignment_id');
    }

    public function getStatusLabelAttribute(): string
    {
        return config(
            "smartcare.teaching_supervision.assignment_statuses.{$this->status}.label",
            'ไม่ระบุ'
        );
    }
}
