<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeachingSupervisionTeamMember extends Model
{
    use HasFactory;

    public const ROLE_CHAIR = 'chair';
    public const ROLE_MEMBER = 'member';
    public const ROLE_SECRETARY = 'secretary';

    protected $fillable = [
        'team_id',
        'user_id',
        'member_role',
        'sort_order',
        'is_active',
        'appointed_at',
        'removed_at',
        'appointed_by',
        'removed_by',
        'removal_reason',
    ];

    protected $casts = [
        'sort_order' => 'integer',
        'is_active' => 'boolean',
        'appointed_at' => 'datetime',
        'removed_at' => 'datetime',
    ];

    protected $appends = [
        'member_role_label',
        'can_evaluate',
        'can_track_team',
        'can_approve_result',
    ];

    public function team()
    {
        return $this->belongsTo(TeachingSupervisionTeam::class, 'team_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function evaluations()
    {
        return $this->hasMany(TeachingSupervisionEvaluation::class, 'team_member_id');
    }

    public function appointer()
    {
        return $this->belongsTo(User::class, 'appointed_by');
    }

    public function remover()
    {
        return $this->belongsTo(User::class, 'removed_by');
    }

    public function getMemberRoleLabelAttribute(): string
    {
        return config(
            "smartcare.teaching_supervision.team_member_roles.{$this->member_role}.label",
            'ไม่ระบุ'
        );
    }

    public function getCanEvaluateAttribute(): bool
    {
        return $this->is_active
            && in_array($this->member_role, [self::ROLE_CHAIR, self::ROLE_MEMBER], true);
    }

    public function getCanTrackTeamAttribute(): bool
    {
        return $this->is_active
            && in_array($this->member_role, [self::ROLE_CHAIR, self::ROLE_SECRETARY], true);
    }

    public function getCanApproveResultAttribute(): bool
    {
        return $this->is_active && $this->member_role === self::ROLE_CHAIR;
    }
}
