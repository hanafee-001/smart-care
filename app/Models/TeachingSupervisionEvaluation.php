<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeachingSupervisionEvaluation extends Model
{
    use HasFactory;

    protected $fillable = [
        'submission_id',
        'team_member_id',
        'evaluator_role_snapshot',
        'evaluator_name_snapshot',
        'status',
        'suggestion',
        'submitted_at',
        'cancelled_at',
        'cancelled_by',
        'cancellation_reason',
        'reopened_at',
        'reopened_by',
    ];

    protected $casts = [
        'submitted_at' => 'datetime',
        'cancelled_at' => 'datetime',
        'reopened_at' => 'datetime',
    ];

    protected $appends = [
        'status_label',
    ];

    public function submission()
    {
        return $this->belongsTo(TeachingSupervisionSubmission::class, 'submission_id');
    }

    public function teamMember()
    {
        return $this->belongsTo(TeachingSupervisionTeamMember::class, 'team_member_id');
    }

    public function scores()
    {
        return $this->hasMany(TeachingSupervisionEvaluationScore::class, 'evaluation_id');
    }

    public function canceller()
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    public function reopener()
    {
        return $this->belongsTo(User::class, 'reopened_by');
    }

    public function getStatusLabelAttribute(): string
    {
        return config(
            "smartcare.teaching_supervision.evaluation_statuses.{$this->status}.label",
            'ไม่ระบุ'
        );
    }
}
