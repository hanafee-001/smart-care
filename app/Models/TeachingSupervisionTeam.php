<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeachingSupervisionTeam extends Model
{
    use HasFactory;

    protected $fillable = [
        'cycle_id',
        'name',
        'description',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'sort_order' => 'integer',
        'is_active' => 'boolean',
    ];

    public function cycle()
    {
        return $this->belongsTo(TeachingSupervisionCycle::class, 'cycle_id');
    }

    public function members()
    {
        return $this->hasMany(TeachingSupervisionTeamMember::class, 'team_id')
            ->orderBy('sort_order');
    }

    public function assignments()
    {
        return $this->hasMany(TeachingSupervisionAssignment::class, 'team_id');
    }

    public function activeEvaluators()
    {
        return $this->members()
            ->where('is_active', true)
            ->whereIn('member_role', ['chair', 'member']);
    }
}
