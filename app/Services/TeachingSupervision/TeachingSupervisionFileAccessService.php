<?php

namespace App\Services\TeachingSupervision;

use App\Models\TeachingSupervisionSubmission;
use App\Models\User;

class TeachingSupervisionFileAccessService
{
    public function canView(User $user, TeachingSupervisionSubmission $submission): bool
    {
        $submission->loadMissing([
            'assignment.teacher',
            'assignment.team.members',
        ]);

        if ((int) $submission->assignment?->teacher?->user_id === (int) $user->id) {
            return true;
        }

        if (
            $user->hasRole('programmer')
            || $user->can('teaching-supervision.track')
            || $user->can('teaching-supervision.view-reports')
            || $user->can('teaching-supervision.release-results')
        ) {
            return true;
        }

        return $submission->assignment?->team?->members
            ?->contains(fn ($member) =>
                (bool) $member->is_active
                && (int) $member->user_id === (int) $user->id
            ) ?? false;
    }
}
