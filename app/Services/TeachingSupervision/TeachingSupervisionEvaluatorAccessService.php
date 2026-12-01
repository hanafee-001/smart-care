<?php

namespace App\Services\TeachingSupervision;

use App\Models\TeachingSupervisionTeamMember;
use App\Models\User;

class TeachingSupervisionEvaluatorAccessService
{
    /**
     * ตรวจสอบ Scope การเป็นคณะกรรมการนิเทศของผู้ใช้
     *
     * Permission บอกว่าผู้ใช้ "ทำอะไรได้" ส่วนข้อมูลชุดคณะกรรมการบอกว่า
     * ผู้ใช้ "มีขอบเขตข้อมูลใด" เมนูงานประเมินจึงต้องผ่านทั้งสองชั้น
     */
    public function forUser(User $user): array
    {
        $memberships = TeachingSupervisionTeamMember::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->whereIn('member_role', [
                TeachingSupervisionTeamMember::ROLE_CHAIR,
                TeachingSupervisionTeamMember::ROLE_MEMBER,
                TeachingSupervisionTeamMember::ROLE_SECRETARY,
            ])
            ->get([
                'id',
                'team_id',
                'member_role',
            ]);

        $roles = $memberships
            ->pluck('member_role')
            ->filter()
            ->unique()
            ->values();

        return [
            'has_active_membership' => $memberships->isNotEmpty(),
            'membership_count' => $memberships->count(),
            'roles' => $roles->all(),
            'can_evaluate' => $roles->contains(fn (string $role) => in_array(
                $role,
                [
                    TeachingSupervisionTeamMember::ROLE_CHAIR,
                    TeachingSupervisionTeamMember::ROLE_MEMBER,
                ],
                true
            )),
            'can_track_team' => $roles->contains(fn (string $role) => in_array(
                $role,
                [
                    TeachingSupervisionTeamMember::ROLE_CHAIR,
                    TeachingSupervisionTeamMember::ROLE_SECRETARY,
                ],
                true
            )),
            'can_approve_result' => $roles->contains(
                TeachingSupervisionTeamMember::ROLE_CHAIR
            ),
        ];
    }
}
