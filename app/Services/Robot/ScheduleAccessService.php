<?php

namespace App\Services\Robot;

use App\Models\User;

/** Resolve scope from authenticated account, never from caller-provided roles. */
final class ScheduleAccessService
{
    public function authorize(User $user, string $kind, int $id): void
    {
        abort_unless(in_array($kind, ['teacher', 'group'], true) && $id > 0, 404);
        abort_unless($user->can('robot.schedule.view'), 403);

        // Narrow roles take precedence over privileged roles. Mixed student/teacher
        // accounts are deliberately limited to the student context.
        if ($user->hasRole('student')) {
            $student = $user->student()->where('is_active', true)->where('status', 'studying')->first();
            abort_unless($student && $kind === 'group' && (int) $student->student_group_id === $id, 403);
            return;
        }
        if ($user->hasRole('teacher')) {
            $teacher = $user->teacher()->where('is_active', true)->first();
            abort_unless($teacher, 403);
            if ($kind === 'teacher') {
                abort_unless((int) $teacher->id === $id, 403);
            } else {
                abort_unless($user->can('advisor-students.view') && $teacher->advisingGroups()
                    ->where('student_groups.id', $id)->where('student_groups.is_active', true)
                    ->where('student_groups.status', 'studying')->exists(), 403);
            }
            return;
        }
        // No implicit broad access for admin, officer or any unrelated role.
        abort_unless($user->hasAnyRole(['programmer', 'admin', 'executive']) && $user->can('robot.schedule.view-all'), 403);
        if ($user->hasRole('executive')) {
            abort_unless($user->executive()->where('is_active', true)->exists(), 403);
        }
    }
}
