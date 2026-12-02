<?php

namespace App\Services\TeachingSupervision;

use App\Models\TeachingSupervisionAssignment;
use App\Models\TeachingSupervisionCycle;
use App\Models\TeachingSupervisionEvaluation;
use App\Models\TeachingSupervisionTeamMember;
use Illuminate\Support\Collection;

class TeachingSupervisionReportService
{
    private const RAW_FULL_SCORE = 50.0;

    private const DIVISORS = [
        'teacher' => 12.5,
        'assistant_teacher' => 12.5,
        'government_teacher' => 10.0,
        'special_teacher' => 10.0,
    ];

    private const SCORE_STATUS_LABELS = [
        'no_score' => 'ยังไม่มีคะแนน',
        'provisional' => 'ผลชั่วคราว',
        'complete' => 'ประเมินครบ',
        'position_review' => 'ตรวจสอบตำแหน่ง',
    ];

    public function build(?int $cycleId, array $filters = []): array
    {
        $filters = $this->normalizeFilters($filters);
        $cycles = $this->cycleOptions();
        $selectedCycle = $this->resolveCycle($cycleId);

        if (! $selectedCycle) {
            return $this->emptyPayload($cycles, $filters);
        }

        $assignments = TeachingSupervisionAssignment::query()
            ->with([
                'teacher.department',
                'teacher.teacherPosition',
                'teacher.teacherRank',
                'team.members',
                'team.members.user.teacher.department',
                'team.members.user.executive.position',
                'team.members.user.executive.division',
                'submission.evaluations.scores.formItem.section',
            ])
            ->where('cycle_id', $selectedCycle->id)
            ->where('status', 'assigned')
            ->get();

        $allRows = $assignments
            ->map(fn (TeachingSupervisionAssignment $assignment) => $this->buildRow($assignment))
            ->values();

        $departmentOptions = $this->departmentOptions($allRows);
        $teamOptions = $this->teamOptions($allRows);

        $rows = $this->applyFilters($allRows, $filters)
            ->sort(fn (array $left, array $right) => $this->compareRows($left, $right))
            ->values();

        return [
            'cycles' => $cycles,
            'selected_cycle' => $this->cyclePayload($selectedCycle),
            'filters' => $filters,
            'status_options' => $this->statusOptions(),
            'department_options' => $departmentOptions,
            'team_options' => $teamOptions,
            'summary' => $this->summary($rows),
            'rows' => $rows->all(),
            'filtered_count' => $rows->count(),
        ];
    }

    private function cycleOptions(): array
    {
        return TeachingSupervisionCycle::query()
            ->with('academicTerm.academicYear')
            ->orderByDesc('id')
            ->get()
            ->map(fn (TeachingSupervisionCycle $cycle) => $this->cyclePayload($cycle))
            ->values()
            ->all();
    }

    private function resolveCycle(?int $cycleId): ?TeachingSupervisionCycle
    {
        $query = TeachingSupervisionCycle::query()
            ->with('academicTerm.academicYear');

        if ($cycleId) {
            return (clone $query)->find($cycleId);
        }

        return (clone $query)
            ->where('status', '!=', 'closed')
            ->orderByDesc('id')
            ->first()
            ?: (clone $query)->orderByDesc('id')->first();
    }

    private function emptyPayload(array $cycles, array $filters): array
    {
        return [
            'cycles' => $cycles,
            'selected_cycle' => null,
            'filters' => $filters,
            'status_options' => $this->statusOptions(),
            'department_options' => [],
            'team_options' => [],
            'summary' => $this->emptySummary(),
            'rows' => [],
            'filtered_count' => 0,
        ];
    }

    private function buildRow(TeachingSupervisionAssignment $assignment): array
    {
        $teacher = $assignment->teacher;
        $submission = $assignment->submission;
        $positionCode = $teacher?->teacherPosition?->code;
        $divisor = self::DIVISORS[$positionCode] ?? null;
        $positionReview = $divisor === null;

        $evaluations = $submission?->evaluations?->keyBy('team_member_id') ?? collect();
        $members = $this->reportMembers($assignment, $evaluations);

        $evaluators = $members
            ->map(function (TeachingSupervisionTeamMember $member) use (
                $evaluations,
                $divisor
            ) {
                /** @var TeachingSupervisionEvaluation|null $evaluation */
                $evaluation = $evaluations->get($member->id);

                return $this->evaluatorPayload($member, $evaluation, $divisor);
            })
            ->values();

        $eligibleCount = $evaluators
            ->where('counts_as_required', true)
            ->count();

        $submittedCount = $evaluators
            ->filter(fn (array $row) =>
                $row['counts_as_required']
                && $row['status'] === 'submitted'
            )
            ->count();

        $validConvertedScores = $evaluators
            ->filter(fn (array $row) =>
                $row['counts_as_required']
                && $row['status'] === 'submitted'
                && $row['data_warning'] === null
                && $row['converted_score'] !== null
            )
            ->pluck('converted_score')
            ->map(fn ($score) => (float) $score)
            ->values();

        $scoreStatus = $this->scoreStatus(
            $positionReview,
            $submittedCount,
            $eligibleCount
        );

        $score = ! $positionReview && $validConvertedScores->isNotEmpty()
            ? round($validConvertedScores->avg(), 2)
            : null;

        $positionSort = $this->positionSort($teacher);
        $submissionStatus = $submission?->status ?: 'not_started';

        return [
            'assignment_id' => $assignment->id,
            'teacher' => [
                'id' => $teacher?->id,
                'first_name' => $teacher?->first_name,
                'last_name' => $teacher?->last_name,
                'full_name' => $teacher?->full_name ?: 'ไม่ระบุชื่อครู',
                'department_id' => $teacher?->department_id,
                'department_name' => $teacher?->department?->name_th,
                'department_short_name' => $teacher?->department?->short_name_th,
                'position_code' => $positionCode,
                'position_label' => $this->positionLabel($teacher),
                'rank_code' => $teacher?->teacherRank?->code,
                'rank_name' => $teacher?->teacherRank?->rank_name,
                'academic_standing' => $teacher?->teacherRank?->academic_standing,
            ],
            'team' => [
                'id' => $assignment->team?->id,
                'name' => $assignment->team?->name ?: 'ไม่ระบุชุดกรรมการ',
            ],
            'submission' => [
                'id' => $submission?->id,
                'status' => $submissionStatus,
                'status_label' => $submission?->status_label ?: 'ยังไม่ส่งข้อมูล',
                'submitted_at' => optional($submission?->submitted_at)->toIso8601String(),
            ],
            'eligible_evaluators_count' => $eligibleCount,
            'submitted_evaluations_count' => $submittedCount,
            'score' => $score,
            'score_status' => $scoreStatus,
            'score_status_label' => self::SCORE_STATUS_LABELS[$scoreStatus],
            'position_sort' => $positionSort,
            'has_data_warning' => $evaluators->contains(
                fn (array $row) => $row['data_warning'] !== null
            ),
            'evaluators' => $evaluators->all(),
        ];
    }

    private function reportMembers(
        TeachingSupervisionAssignment $assignment,
        Collection $evaluations
    ): Collection {
        $members = $assignment->team?->members ?? collect();

        $activeEvaluatorMembers = $members
            ->filter(fn (TeachingSupervisionTeamMember $member) =>
                (bool) $member->is_active
                && in_array($member->member_role, [
                    TeachingSupervisionTeamMember::ROLE_CHAIR,
                    TeachingSupervisionTeamMember::ROLE_MEMBER,
                ], true)
            );

        // เก็บผู้ประเมินที่ถูกยกเว้นไว้ในรายละเอียด แม้สมาชิกถูกปิดใช้งานภายหลัง
        $cancelledMemberIds = $evaluations
            ->filter(fn (TeachingSupervisionEvaluation $evaluation) =>
                $evaluation->status === 'cancelled'
            )
            ->pluck('team_member_id');

        $cancelledMembers = $members
            ->filter(fn (TeachingSupervisionTeamMember $member) =>
                $cancelledMemberIds->contains($member->id)
                && in_array($member->member_role, [
                    TeachingSupervisionTeamMember::ROLE_CHAIR,
                    TeachingSupervisionTeamMember::ROLE_MEMBER,
                ], true)
            );

        return $activeEvaluatorMembers
            ->concat($cancelledMembers)
            ->unique('id')
            ->sortBy(fn (TeachingSupervisionTeamMember $member) => sprintf(
                '%06d|%06d',
                (int) $member->sort_order,
                (int) $member->id
            ))
            ->values();
    }

    private function evaluatorPayload(
        TeachingSupervisionTeamMember $member,
        ?TeachingSupervisionEvaluation $evaluation,
        ?float $divisor
    ): array {
        $status = $evaluation?->status ?: 'pending';
        $countsAsRequired = (bool) $member->is_active
            && in_array($member->member_role, [
                TeachingSupervisionTeamMember::ROLE_CHAIR,
                TeachingSupervisionTeamMember::ROLE_MEMBER,
            ], true)
            && $status !== 'cancelled';

        $rawScore = null;
        $convertedScore = null;
        $dataWarning = null;
        $scoreItems = [];

        if ($evaluation?->status === 'submitted') {
            $rawScore = (float) $evaluation->scores->sum('score');

            if ($rawScore < 0 || $rawScore > self::RAW_FULL_SCORE) {
                $dataWarning = 'ข้อมูลคะแนนผิดปกติ';
            } elseif ($divisor !== null) {
                $convertedScore = round($rawScore / $divisor, 2);
            }

            $scoreItems = $evaluation->scores
                ->sortBy(function ($score) {
                    $section = $score->formItem?->section;
                    $item = $score->formItem;

                    return sprintf(
                        '%06d|%06d|%06d|%06d',
                        (int) ($section?->sort_order ?? 0),
                        (int) ($section?->id ?? 0),
                        (int) ($item?->sort_order ?? 0),
                        (int) ($item?->id ?? 0)
                    );
                })
                ->map(fn ($score) => [
                    'section_title' => $score->formItem?->section?->title,
                    'item_no' => $score->formItem?->item_no,
                    'description' => $score->formItem?->description,
                    'score' => $score->score !== null ? (float) $score->score : null,
                    'note' => $score->note,
                ])
                ->values()
                ->all();
        }

        return [
            'team_member_id' => $member->id,
            'name' => $evaluation?->evaluator_name_snapshot
                ?: $this->memberName($member),
            'role' => $member->member_role,
            'role_label' => $member->member_role_label,
            'status' => $status,
            'status_label' => $this->evaluationStatusLabel($status),
            'counts_as_required' => $countsAsRequired,
            'raw_score' => $rawScore,
            'full_score' => self::RAW_FULL_SCORE,
            'divisor' => $divisor,
            'converted_score' => $convertedScore,
            'submitted_at' => optional($evaluation?->submitted_at)->toIso8601String(),
            'score_items' => $scoreItems,
            'data_warning' => $dataWarning,
        ];
    }

    private function scoreStatus(
        bool $positionReview,
        int $submittedCount,
        int $eligibleCount
    ): string {
        if ($positionReview) {
            return 'position_review';
        }

        if ($submittedCount === 0) {
            return 'no_score';
        }

        if ($eligibleCount > 0 && $submittedCount >= $eligibleCount) {
            return 'complete';
        }

        return 'provisional';
    }

    private function applyFilters(Collection $rows, array $filters): Collection
    {
        return $rows->filter(function (array $row) use ($filters) {
            if ($filters['search'] !== '') {
                $needle = $this->normalizeText($filters['search']);
                $haystack = $this->normalizeText(implode(' ', array_filter([
                    $row['teacher']['full_name'] ?? null,
                    $row['teacher']['first_name'] ?? null,
                    $row['teacher']['last_name'] ?? null,
                    $row['teacher']['department_name'] ?? null,
                    $row['team']['name'] ?? null,
                ])));

                if (! str_contains($haystack, $needle)) {
                    return false;
                }
            }

            if ($filters['department_id'] !== null
                && (int) ($row['teacher']['department_id'] ?? 0) !== $filters['department_id']) {
                return false;
            }

            if ($filters['team_id'] !== null
                && (int) ($row['team']['id'] ?? 0) !== $filters['team_id']) {
                return false;
            }

            if ($filters['status'] !== ''
                && $row['score_status'] !== $filters['status']) {
                return false;
            }

            return true;
        });
    }

    private function compareRows(array $left, array $right): int
    {
        $positionCompare = ((int) $left['position_sort']) <=> ((int) $right['position_sort']);

        if ($positionCompare !== 0) {
            return $positionCompare;
        }

        $firstCompare = strcmp(
            $this->normalizeText($left['teacher']['first_name'] ?? ''),
            $this->normalizeText($right['teacher']['first_name'] ?? '')
        );

        if ($firstCompare !== 0) {
            return $firstCompare;
        }

        return strcmp(
            $this->normalizeText($left['teacher']['last_name'] ?? ''),
            $this->normalizeText($right['teacher']['last_name'] ?? '')
        );
    }

    private function positionSort($teacher): int
    {
        $code = $teacher?->teacherPosition?->code;

        if ($code === 'teacher') {
            $rankText = $this->normalizeText(implode(' ', array_filter([
                $teacher?->teacherRank?->code,
                $teacher?->teacherRank?->rank_name,
                $teacher?->teacherRank?->academic_standing,
                $teacher?->position,
            ])));

            if ($this->containsRank($rankText, 4)) {
                return 30;
            }

            if ($this->containsRank($rankText, 3)) {
                return 40;
            }

            if ($this->containsRank($rankText, 2)) {
                return 50;
            }

            // teacher ที่ไม่มีอันดับระบุ ใช้กลุ่ม คศ.1 ตาม normalization เดิม
            return 60;
        }

        return match ($code) {
            'assistant_teacher' => 70,
            'government_teacher' => 80,
            'special_teacher' => 90,
            default => 900,
        };
    }

    private function containsRank(string $value, int $rank): bool
    {
        $patterns = [
            "คศ.{$rank}",
            "คศ {$rank}",
            "คศ{$rank}",
            "k{$rank}",
            "kh{$rank}",
            "ks{$rank}",
            "rank{$rank}",
            "rank_{$rank}",
        ];

        if (collect($patterns)->contains(
            fn (string $pattern) => str_contains($value, $pattern)
        )) {
            return true;
        }

        if ($rank === 4 && str_contains($value, 'เชี่ยวชาญ')) {
            return true;
        }

        if ($rank === 3 && str_contains($value, 'ชำนาญการพิเศษ')) {
            return true;
        }

        if ($rank === 2
            && str_contains($value, 'ชำนาญการ')
            && ! str_contains($value, 'ชำนาญการพิเศษ')) {
            return true;
        }

        return preg_match('/(?:^|[^0-9])'.preg_quote((string) $rank, '/').'(?:$|[^0-9])/u', $value) === 1;
    }

    private function positionLabel($teacher): string
    {
        if (filled($teacher?->position)) {
            return trim((string) $teacher->position);
        }

        $parts = collect([
            $teacher?->teacherPosition?->name_th,
            $teacher?->teacherRank?->rank_name,
        ])->filter(fn ($value) => filled($value));

        return $parts->isNotEmpty()
            ? $parts->implode(' ')
            : 'ตรวจสอบตำแหน่ง';
    }

    private function memberName(TeachingSupervisionTeamMember $member): string
    {
        $user = $member->user;

        return $user?->executive?->full_name
            ?: $user?->teacher?->full_name
            ?: $user?->name
            ?: 'ไม่ระบุชื่อผู้ประเมิน';
    }

    private function evaluationStatusLabel(string $status): string
    {
        return match ($status) {
            'submitted' => 'ส่งแล้ว',
            'draft' => 'บันทึกร่าง',
            'cancelled' => 'ยกเว้นการประเมิน',
            default => 'ยังไม่ส่ง',
        };
    }

    private function departmentOptions(Collection $rows): array
    {
        return $rows
            ->map(fn (array $row) => [
                'id' => $row['teacher']['department_id'] ?? null,
                'name' => $row['teacher']['department_name']
                    ?: $row['teacher']['department_short_name']
                    ?: 'ไม่ระบุแผนก',
            ])
            ->filter(fn (array $item) => $item['id'] !== null)
            ->unique('id')
            ->sortBy(fn (array $item) => $this->normalizeText($item['name']))
            ->values()
            ->all();
    }

    private function teamOptions(Collection $rows): array
    {
        return $rows
            ->map(fn (array $row) => [
                'id' => $row['team']['id'] ?? null,
                'name' => $row['team']['name'] ?? 'ไม่ระบุชุดกรรมการ',
            ])
            ->filter(fn (array $item) => $item['id'] !== null)
            ->unique('id')
            ->sortBy(fn (array $item) => $this->normalizeText($item['name']))
            ->values()
            ->all();
    }

    private function summary(Collection $rows): array
    {
        $notSubmitted = $rows->filter(fn (array $row) => in_array(
            $row['submission']['status'],
            ['not_started', 'draft', 'returned'],
            true
        ))->count();

        $complete = $rows->where('score_status', 'complete')->count();

        $inProgress = $rows->filter(fn (array $row) =>
            ! in_array(
                $row['submission']['status'],
                ['not_started', 'draft', 'returned'],
                true
            )
            && $row['score_status'] !== 'complete'
        )->count();

        return [
            'total' => $rows->count(),
            'not_submitted' => $notSubmitted,
            'in_progress' => $inProgress,
            'complete' => $complete,
            'no_score' => $rows->where('score_status', 'no_score')->count(),
            'provisional' => $rows->where('score_status', 'provisional')->count(),
            'position_review' => $rows->where('score_status', 'position_review')->count(),
        ];
    }

    private function emptySummary(): array
    {
        return [
            'total' => 0,
            'not_submitted' => 0,
            'in_progress' => 0,
            'complete' => 0,
            'no_score' => 0,
            'provisional' => 0,
            'position_review' => 0,
        ];
    }

    private function statusOptions(): array
    {
        return [
            ['value' => 'no_score', 'label' => self::SCORE_STATUS_LABELS['no_score']],
            ['value' => 'provisional', 'label' => self::SCORE_STATUS_LABELS['provisional']],
            ['value' => 'complete', 'label' => self::SCORE_STATUS_LABELS['complete']],
        ];
    }

    private function normalizeFilters(array $filters): array
    {
        return [
            'search' => trim((string) ($filters['search'] ?? '')),
            'department_id' => filled($filters['department_id'] ?? null)
                ? (int) $filters['department_id']
                : null,
            'team_id' => filled($filters['team_id'] ?? null)
                ? (int) $filters['team_id']
                : null,
            'status' => trim((string) ($filters['status'] ?? '')),
        ];
    }

    private function normalizeText(?string $value): string
    {
        $value = trim((string) $value);

        return function_exists('mb_strtolower')
            ? mb_strtolower($value, 'UTF-8')
            : strtolower($value);
    }

    private function cyclePayload(TeachingSupervisionCycle $cycle): array
    {
        $term = $cycle->academicTerm;
        $termNo = $term?->term_no ?? $term?->term;
        $year = $term?->academicYear?->year
            ?? $term?->academicYear?->name_th;

        $termLabel = $termNo !== null
            ? trim("ภาคเรียนที่ {$termNo}/{$year}", '/')
            : null;

        return [
            'id' => $cycle->id,
            'name' => $cycle->name,
            'status' => $cycle->status,
            'status_label' => $cycle->status_label,
            'term_label' => $termLabel,
        ];
    }
}
