<?php

namespace App\Services\TeachingSupervision;

use App\Models\TeachingSupervisionAssignment;
use App\Models\TeachingSupervisionEvaluation;
use App\Models\TeachingSupervisionSubmission;
use App\Models\TeachingSupervisionTeamMember;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Collection;

class TeachingSupervisionEvaluationWorkspaceService
{
    private const VISIBLE_CYCLE_STATUSES = [
        'evaluation_open',
        'completed',
        'closed',
    ];

    private const VISIBLE_SUBMISSION_STATUSES = [
        'submitted',
        'in_review',
        'evaluated',
        'approved',
        'released',
    ];

    public function pagePayload(User $user, ?int $assignmentId = null): array
    {
        $memberships = TeachingSupervisionTeamMember::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->get()
            ->keyBy('team_id');

        if ($memberships->isEmpty()) {
            return $this->emptyPayload();
        }

        $assignments = TeachingSupervisionAssignment::query()
            ->with([
                'teacher.department',
                'cycle.academicTerm.academicYear',
                'cycle.sections' => fn ($query) => $query
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->orderBy('id'),
                'cycle.sections.items' => fn ($query) => $query
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->orderBy('id'),
                'team.members' => fn ($query) => $query
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->orderBy('id'),
                'team.members.user.teacher.department',
                'team.members.user.executive.position',
                'team.members.user.executive.division',
                'submission.classSchedule.subject',
                'submission.classSchedule.studentGroups.department',
                'submission.classSchedule.studentGroups.program',
                'submission.classSchedule.studentGroups.educationLevel',
                'submission.scheduleGroup.classSchedule.subject',
                'submission.scheduleGroup.classSchedule.studentGroups.department',
                'submission.scheduleGroup.classSchedule.studentGroups.program',
                'submission.scheduleGroup.classSchedule.studentGroups.educationLevel',
                'submission.evaluations.scores',
            ])
            ->whereIn('team_id', $memberships->keys())
            ->where('status', 'assigned')
            ->whereHas('cycle', function ($query) {
                $query->whereIn('status', self::VISIBLE_CYCLE_STATUSES);
            })
            ->whereHas('submission', function ($query) {
                $query->whereIn('status', self::VISIBLE_SUBMISSION_STATUSES);
            })
            ->orderByDesc('id')
            ->get();

        $selected = $this->resolveSelectedAssignment(
            $assignments,
            $memberships,
            $assignmentId
        );

        $summaries = $assignments
            ->map(function (TeachingSupervisionAssignment $assignment) use ($memberships) {
                $member = $memberships->get($assignment->team_id);

                return $this->assignmentSummary($assignment, $member);
            })
            ->values();

        return [
            'summary' => $this->summaryCounts($summaries),
            'assignments' => $summaries,
            'selected_assignment' => $selected
                ? $this->assignmentDetail(
                    $selected,
                    $memberships->get($selected->team_id)
                )
                : null,
            'filters' => [
                'statuses' => [
                    ['value' => 'all', 'label' => 'ทั้งหมด'],
                    ['value' => 'pending', 'label' => 'ยังไม่เริ่ม'],
                    ['value' => 'draft', 'label' => 'บันทึกร่าง'],
                    ['value' => 'submitted', 'label' => 'ส่งผลแล้ว'],
                    ['value' => 'tracking', 'label' => 'ติดตามข้อมูล'],
                ],
            ],
        ];
    }

    private function emptyPayload(): array
    {
        return [
            'summary' => [
                'total' => 0,
                'pending' => 0,
                'draft' => 0,
                'submitted' => 0,
                'tracking' => 0,
            ],
            'assignments' => [],
            'selected_assignment' => null,
            'filters' => [
                'statuses' => [
                    ['value' => 'all', 'label' => 'ทั้งหมด'],
                    ['value' => 'pending', 'label' => 'ยังไม่เริ่ม'],
                    ['value' => 'draft', 'label' => 'บันทึกร่าง'],
                    ['value' => 'submitted', 'label' => 'ส่งผลแล้ว'],
                    ['value' => 'tracking', 'label' => 'ติดตามข้อมูล'],
                ],
            ],
        ];
    }

    private function resolveSelectedAssignment(
        Collection $assignments,
        Collection $memberships,
        ?int $assignmentId
    ): ?TeachingSupervisionAssignment {
        if ($assignmentId) {
            $selected = $assignments->firstWhere('id', $assignmentId);

            if (! $selected) {
                throw new AuthorizationException(
                    'คุณไม่มีสิทธิ์เปิดงานประเมินรายการนี้ หรือรายการยังไม่เปิดให้ประเมิน'
                );
            }

            return $selected;
        }

        return $assignments->first(function (TeachingSupervisionAssignment $assignment) use ($memberships) {
            $member = $memberships->get($assignment->team_id);
            $evaluation = $this->ownEvaluation($assignment, $member);

            return $member?->can_evaluate
                && in_array($evaluation?->status, [null, 'pending', 'draft'], true);
        }) ?? $assignments->first();
    }

    private function assignmentSummary(
        TeachingSupervisionAssignment $assignment,
        ?TeachingSupervisionTeamMember $member
    ): array {
        $submission = $assignment->submission;
        $evaluation = $this->ownEvaluation($assignment, $member);
        $evaluationState = $this->evaluationState($member, $evaluation);
        $schedule = $this->submissionSchedule($submission);

        return [
            'id' => $assignment->id,
            'teacher' => $this->teacherPayload($assignment),
            'cycle' => [
                'id' => $assignment->cycle?->id,
                'name' => $assignment->cycle?->name,
                'status' => $assignment->cycle?->status,
                'status_label' => $assignment->cycle?->status_label,
                'term_label' => $this->termLabel($assignment),
                'evaluation_start_date' => optional(
                    $assignment->cycle?->evaluation_start_date
                )->toDateString(),
                'evaluation_end_date' => optional(
                    $assignment->cycle?->evaluation_end_date
                )->toDateString(),
            ],
            'team' => [
                'id' => $assignment->team?->id,
                'name' => $assignment->team?->name,
            ],
            'member' => $this->memberPayload($member),
            'schedule' => $this->schedulePayload($schedule),
            'lesson_unit_no' => $submission?->lesson_unit_no,
            'lesson_unit_title' => $submission?->lesson_unit_title,
            'submission_status' => $submission?->status,
            'submission_status_label' => $submission?->status_label,
            'submitted_at' => optional($submission?->submitted_at)->toIso8601String(),
            'evaluation' => $evaluationState,
        ];
    }

    private function assignmentDetail(
        TeachingSupervisionAssignment $assignment,
        ?TeachingSupervisionTeamMember $member
    ): array {
        if (! $member || ! $member->is_active) {
            throw new AuthorizationException('คุณไม่ได้เป็นสมาชิกของชุดคณะกรรมการนี้');
        }

        $submission = $assignment->submission;
        $evaluation = $this->ownEvaluation($assignment, $member);
        $schedule = $this->submissionSchedule($submission);

        $sections = $assignment->cycle?->sections ?? collect();
        $activeItems = $sections
            ->flatMap(fn ($section) => $section->items ?? collect())
            ->values();

        return [
            ...$this->assignmentSummary($assignment, $member),
            'submission' => [
                'id' => $submission?->id,
                'status' => $submission?->status,
                'status_label' => $submission?->status_label,
                'lesson_unit_no' => $submission?->lesson_unit_no,
                'lesson_unit_title' => $submission?->lesson_unit_title,
                'learning_outcomes' => $submission?->learning_outcomes,
                'additional_note' => $submission?->additional_note,
                'teaching_methods' => $submission?->teaching_methods,
                'teaching_tools' => $submission?->teaching_tools,
                'submitted_at' => optional($submission?->submitted_at)->toIso8601String(),
                'lesson_plan' => $submission?->lesson_plan_path ? [
                    'name' => $submission->lesson_plan_original_name,
                    'mime_type' => $submission->lesson_plan_mime_type,
                    'size' => $submission->lesson_plan_size,
                    'url' => route(
                        'spa.teaching-supervision.files.lesson-plan',
                        ['submission' => $submission->id],
                        false
                    ),
                ] : null,
                'video' => $this->videoPayload($submission),
            ],
            'form_summary' => [
                'sections_count' => $sections->count(),
                'items_count' => $activeItems->count(),
                'score_min' => (int) config(
                    'smartcare.teaching_supervision.score.min',
                    1
                ),
                'score_max' => (int) config(
                    'smartcare.teaching_supervision.score.max',
                    5
                ),
            ],
            'evaluation_form' => $this->evaluationFormPayload(
                $sections,
                $evaluation,
                $submission
            ),
            'committee_members' => $assignment->team?->members
                ?->map(fn (TeachingSupervisionTeamMember $teamMember) =>
                    $this->committeeMemberPayload($teamMember)
                )
                ->values()
                ->all() ?? [],
            'access_state' => $this->accessState(
                $assignment,
                $member,
                $evaluation
            ),
        ];
    }

    private function ownEvaluation(
        TeachingSupervisionAssignment $assignment,
        ?TeachingSupervisionTeamMember $member
    ): ?TeachingSupervisionEvaluation {
        if (! $member || ! $assignment->submission) {
            return null;
        }

        return $assignment->submission->evaluations
            ?->firstWhere('team_member_id', $member->id);
    }

    private function evaluationState(
        ?TeachingSupervisionTeamMember $member,
        ?TeachingSupervisionEvaluation $evaluation
    ): array {
        if (! $member?->can_evaluate) {
            return [
                'id' => null,
                'status' => 'tracking',
                'status_label' => 'ติดตามข้อมูล',
                'submitted_at' => null,
                'scores_count' => 0,
                'can_evaluate' => false,
            ];
        }

        $status = $evaluation?->status ?: 'pending';

        return [
            'id' => $evaluation?->id,
            'status' => $status,
            'status_label' => $evaluation?->status_label ?: 'ยังไม่เริ่ม',
            'suggestion' => $evaluation?->suggestion,
            'submitted_at' => optional($evaluation?->submitted_at)->toIso8601String(),
            'updated_at' => optional($evaluation?->updated_at)->toIso8601String(),
            'scores_count' => $evaluation?->scores?->whereNotNull('score')->count() ?? 0,
            'can_evaluate' => true,
        ];
    }

    private function accessState(
        TeachingSupervisionAssignment $assignment,
        TeachingSupervisionTeamMember $member,
        ?TeachingSupervisionEvaluation $evaluation
    ): array {
        if (! $member->can_evaluate) {
            return [
                'can_view' => true,
                'can_evaluate' => false,
                'reason_code' => 'tracking_only',
                'message' => 'ตำแหน่งเลขานุการสามารถดูข้อมูลและติดตามความครบถ้วนได้ แต่ไม่ให้คะแนน',
            ];
        }

        if ($assignment->cycle?->status !== 'evaluation_open') {
            return [
                'can_view' => true,
                'can_evaluate' => false,
                'reason_code' => 'evaluation_closed',
                'message' => 'รอบนิเทศนี้ไม่ได้อยู่ในช่วงเปิดประเมิน',
            ];
        }

        $today = now(config('app.timezone', 'Asia/Bangkok'))->startOfDay();
        $start = $assignment->cycle?->evaluation_start_date?->copy()->startOfDay();
        $end = $assignment->cycle?->evaluation_end_date?->copy()->endOfDay();

        if ($start && $today->lt($start)) {
            return [
                'can_view' => true,
                'can_evaluate' => false,
                'reason_code' => 'evaluation_not_started',
                'message' => 'ยังไม่ถึงช่วงเวลาประเมิน',
            ];
        }

        if ($end && $today->gt($end)) {
            return [
                'can_view' => true,
                'can_evaluate' => false,
                'reason_code' => 'evaluation_expired',
                'message' => 'พ้นกำหนดประเมินแล้ว',
            ];
        }

        if ($evaluation?->status === 'submitted') {
            return [
                'can_view' => true,
                'can_evaluate' => false,
                'reason_code' => 'evaluation_submitted',
                'message' => 'คุณส่งผลประเมินรายการนี้แล้ว',
            ];
        }

        if (! in_array($assignment->submission?->status, ['submitted', 'in_review'], true)) {
            return [
                'can_view' => true,
                'can_evaluate' => false,
                'reason_code' => 'submission_locked',
                'message' => 'ข้อมูลรับการนิเทศรายการนี้ถูกปิดการประเมินแล้ว',
            ];
        }

        return [
            'can_view' => true,
            'can_evaluate' => true,
            'reason_code' => null,
            'message' => 'รายการพร้อมสำหรับการประเมิน',
        ];
    }

    private function evaluationFormPayload(
        Collection $sections,
        ?TeachingSupervisionEvaluation $evaluation,
        $submission
    ): array {
        $scoreMap = $evaluation?->scores?->keyBy('form_item_id') ?? collect();
        $scoreMin = (int) config('smartcare.teaching_supervision.score.min', 1);
        $scoreMax = (int) config('smartcare.teaching_supervision.score.max', 5);

        $sectionPayloads = $sections
            ->where('is_active', true)
            ->map(function ($section) use ($scoreMap, $submission) {
                return [
                    'id' => $section->id,
                    'title' => $section->title,
                    'description' => $section->description,
                    'items' => ($section->items ?? collect())
                        ->where('is_active', true)
                        ->map(function ($item) use ($scoreMap, $submission) {
                            $savedScore = $scoreMap->get($item->id);

                            return [
                                'id' => $item->id,
                                'item_no' => $item->item_no,
                                'description' => $item->description,
                                'requires_note' => (bool) $item->requires_note
                                    && ! filled($item->teacher_evidence_key),
                                'note_label' => $item->note_label,
                                ...$this->teacherEvidencePayload($item, $submission),
                                'weight' => (float) $item->weight,
                                'score' => $savedScore?->score,
                                'note' => $savedScore?->note,
                            ];
                        })
                        ->values()
                        ->all(),
                ];
            })
            ->values();

        $items = $sectionPayloads->flatMap(fn ($section) => $section['items']);
        $weightedScore = $items->sum(function ($item) {
            return $item['score'] !== null
                ? ((float) $item['score'] * (float) $item['weight'])
                : 0;
        });
        $weightedMax = $items->sum(
            fn ($item) => (float) $item['weight'] * $scoreMax
        );

        return [
            'score_min' => $scoreMin,
            'score_max' => $scoreMax,
            'sections' => $sectionPayloads->all(),
            'suggestion' => $evaluation?->suggestion ?: '',
            'answered_items' => $items->whereNotNull('score')->count(),
            'total_items' => $items->count(),
            'weighted_score' => round($weightedScore, 2),
            'weighted_max' => round($weightedMax, 2),
            'score_percent' => $weightedMax > 0
                ? round(($weightedScore / $weightedMax) * 100, 1)
                : 0,
            'evaluation_updated_at' => optional(
                $evaluation?->updated_at
            )->toIso8601String(),
        ];
    }

    private function teacherEvidencePayload($item, $submission): array
    {
        $key = $item->teacher_evidence_key;

        if (! filled($key)) {
            return [
                'teacher_evidence_key' => null,
                'teacher_evidence_label' => null,
                'teacher_evidence_value' => null,
            ];
        }

        return match ($key) {
            'teaching_methods' => [
                'teacher_evidence_key' => $key,
                'teacher_evidence_label' => 'เทคนิคหรือวิธีการสอนที่ใช้',
                'teacher_evidence_value' => $submission?->teaching_methods,
            ],
            'teaching_tools' => [
                'teacher_evidence_key' => $key,
                'teacher_evidence_label' => 'สื่อและเครื่องมือที่ใช้',
                'teacher_evidence_value' => $submission?->teaching_tools,
            ],
            default => [
                'teacher_evidence_key' => null,
                'teacher_evidence_label' => null,
                'teacher_evidence_value' => null,
            ],
        };
    }

    private function summaryCounts(Collection $summaries): array
    {
        return [
            'total' => $summaries->count(),
            'pending' => $summaries
                ->where('evaluation.status', 'pending')
                ->count(),
            'draft' => $summaries
                ->where('evaluation.status', 'draft')
                ->count(),
            'submitted' => $summaries
                ->where('evaluation.status', 'submitted')
                ->count(),
            'tracking' => $summaries
                ->where('evaluation.status', 'tracking')
                ->count(),
        ];
    }

    private function teacherPayload(TeachingSupervisionAssignment $assignment): array
    {
        $teacher = $assignment->teacher;

        return [
            'id' => $teacher?->id,
            'name' => $teacher?->full_name ?: 'ไม่ระบุชื่อครู',
            'position' => $teacher?->position,
            'department_name' => $teacher?->department?->name_th,
            'department_short_name' => $teacher?->department?->short_name_th,
        ];
    }

    private function memberPayload(?TeachingSupervisionTeamMember $member): array
    {
        return [
            'id' => $member?->id,
            'member_role' => $member?->member_role,
            'member_role_label' => $member?->member_role_label,
            'can_evaluate' => (bool) $member?->can_evaluate,
            'can_track_team' => (bool) $member?->can_track_team,
            'can_approve_result' => (bool) $member?->can_approve_result,
        ];
    }

    private function committeeMemberPayload(
        TeachingSupervisionTeamMember $member
    ): array {
        $user = $member->user;
        $teacher = $user?->teacher;
        $executive = $user?->executive;

        $name = $executive?->full_name
            ?: $teacher?->full_name
            ?: $user?->name
            ?: 'ไม่ระบุชื่อ';

        $position = null;

        if ($executive) {
            $position = collect([
                $executive->position?->name_th,
                $executive->division?->name_th,
            ])->filter()->implode(' ');
        } elseif ($teacher) {
            $position = $teacher->position;
        }

        return [
            'id' => $member->id,
            'name' => $name,
            'position_label' => $position ?: null,
            'department_name' => $teacher?->department?->name_th,
            'member_role' => $member->member_role,
            'member_role_label' => $member->member_role_label,
            'can_evaluate' => (bool) $member->can_evaluate,
        ];
    }

    private function submissionSchedule($submission)
    {
        if (! $submission) {
            return null;
        }

        return $submission->classSchedule
            ?: $submission->scheduleGroup?->classSchedule;
    }

    private function schedulePayload($schedule): ?array
    {
        if (! $schedule) {
            return null;
        }

        $schedule->loadMissing([
            'subject',
            'studentGroups.department',
            'studentGroups.program',
            'studentGroups.educationLevel',
        ]);

        $groups = $schedule->studentGroups?->values() ?? collect();

        return [
            'id' => $schedule->id,
            'subject_code' => $schedule->subject?->subject_code,
            'subject_name' => $schedule->subject?->name_th,
            'group_name' => $this->groupDisplayLabel($groups),
            'group_names' => $groups
                ->map(fn ($group) => $this->singleGroupLabel($group))
                ->filter()
                ->values()
                ->all(),
            'day_label' => $schedule->day_label,
            'period_label' => $schedule->period_label,
            'time_label' => $schedule->period_time_label,
            'room' => $schedule->room,
        ];
    }

    private function groupDisplayLabel(Collection $groups): string
    {
        $labels = $groups
            ->map(fn ($group) => $this->singleGroupLabel($group))
            ->filter()
            ->unique()
            ->values();

        if ($labels->isEmpty()) {
            return 'ไม่ระบุกลุ่มผู้เรียน';
        }

        if ($labels->count() === 1) {
            return (string) $labels->first();
        }

        $parsed = $labels->map(function (string $label) {
            if (! preg_match('/^(.*?\/)(\d+)(\s+.*)?$/u', $label, $matches)) {
                return null;
            }

            return [
                'prefix' => $matches[1],
                'number' => (int) $matches[2],
                'suffix' => $matches[3] ?? '',
            ];
        });

        $canCompact = $parsed->every(fn ($item) => is_array($item))
            && $parsed->pluck('prefix')->unique()->count() === 1
            && $parsed->pluck('suffix')->unique()->count() === 1;

        if (! $canCompact) {
            return $labels->implode(', ');
        }

        $numbers = $parsed
            ->pluck('number')
            ->unique()
            ->sort()
            ->values()
            ->all();

        return $parsed->first()['prefix']
            .$this->compactNumberRanges($numbers)
            .$parsed->first()['suffix'];
    }

    private function singleGroupLabel($group): string
    {
        return (string) (
            $group?->short_name_th
            ?: $group?->name_th
            ?: $group?->group_code
            ?: ''
        );
    }

    private function compactNumberRanges(array $numbers): string
    {
        if ($numbers === []) {
            return '';
        }

        sort($numbers);

        $ranges = [];
        $start = $numbers[0];
        $previous = $numbers[0];

        foreach (array_slice($numbers, 1) as $number) {
            if ($number === $previous + 1) {
                $previous = $number;
                continue;
            }

            $ranges[] = $start === $previous
                ? (string) $start
                : "{$start}-{$previous}";

            $start = $number;
            $previous = $number;
        }

        $ranges[] = $start === $previous
            ? (string) $start
            : "{$start}-{$previous}";

        return implode(',', $ranges);
    }

    private function termLabel(TeachingSupervisionAssignment $assignment): ?string
    {
        $term = $assignment->cycle?->academicTerm;

        if (! $term) {
            return null;
        }

        $termNo = $term->term_no ?? $term->term ?? '-';
        $year = $term->academicYear?->year
            ?? $term->academicYear?->name_th
            ?? '';

        return trim("ภาคเรียนที่ {$termNo}/{$year}", '/');
    }

    private function videoPayload(?TeachingSupervisionSubmission $submission): ?array
    {
        if (! $submission) {
            return null;
        }

        if ($submission->video_source_type === 'external_link' && filled($submission->video_url)) {
            return [
                'source_type' => 'external_link',
                'name' => 'ลิงก์คลิปการสอน',
                'provider' => $submission->video_provider ?: 'other',
                'url' => $submission->video_url,
                'is_external' => true,
            ];
        }

        if (! filled($submission->video_path)) {
            return null;
        }

        return [
            'source_type' => 'upload',
            'name' => $submission->video_original_name,
            'mime_type' => $submission->video_mime_type,
            'size' => $submission->video_size,
            'duration_seconds' => $submission->video_duration_seconds,
            'url' => route(
                'spa.teaching-supervision.files.video',
                ['submission' => $submission->id],
                false
            ),
            'is_external' => false,
        ];
    }
}
