<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\TeachingSupervisionAssignment;
use App\Models\TeachingSupervisionCycle;
use App\Models\TeachingSupervisionSubmission;
use App\Models\TeachingSupervisionTeam;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class TeachingSupervisionTrackingController extends Controller
{
    public function index(Request $request)
    {
        $abilities = [
            'can_return_submission' => $request->user()->can(
                'teaching-supervision.return-submission'
            ),
        ];

        $statusKeys = array_keys($this->trackingStatuses());

        $validated = $request->validate([
            'cycle_id' => [
                'nullable',
                'integer',
                'exists:teaching_supervision_cycles,id',
            ],
            'search' => ['nullable', 'string', 'max:255'],
            'department_id' => ['nullable', 'integer', 'exists:departments,id'],
            'team_id' => [
                'nullable',
                'integer',
                'exists:teaching_supervision_teams,id',
            ],
            'status' => [
                'nullable',
                'string',
                Rule::in($statusKeys),
            ],
        ]);

        $cycles = TeachingSupervisionCycle::query()
            ->with('academicTerm.academicYear')
            ->withCount([
                'assignments as active_assignments_count' => fn ($query) => $query
                    ->where('status', 'assigned'),
            ])
            ->latest('id')
            ->get();

        $selectedCycleId = $validated['cycle_id'] ?? null;

        if (!$selectedCycleId) {
            $selectedCycleId = $cycles
                ->first(fn (TeachingSupervisionCycle $cycle) =>
                    !in_array($cycle->status, ['closed'], true)
                )?->id
                ?? $cycles->first()?->id;
        }

        $filters = [
            'cycle_id' => $selectedCycleId,
            'search' => trim((string) ($validated['search'] ?? '')),
            'department_id' => $validated['department_id'] ?? null,
            'team_id' => $validated['team_id'] ?? null,
            'status' => $validated['status'] ?? null,
        ];

        $cycleOptions = $cycles
            ->map(fn (TeachingSupervisionCycle $cycle) => [
                'id' => $cycle->id,
                'label' => $this->cycleLabel($cycle),
                'status' => $cycle->status,
                'status_label' => $cycle->status_label,
                'assignments_count' => (int) $cycle->active_assignments_count,
            ])
            ->values();

        if (!$selectedCycleId) {
            return Inertia::render('TeachingSupervision/Tracking', [
                'cycles' => $cycleOptions,
                'selectedCycle' => null,
                'tracking' => null,
                'filters' => $filters,
                'statusOptions' => $this->trackingStatusOptions(),
                'departmentOptions' => [],
                'teamOptions' => [],
                'abilities' => $abilities,
            ]);
        }

        $selectedCycle = TeachingSupervisionCycle::query()
            ->with('academicTerm.academicYear')
            ->findOrFail($selectedCycleId);

        $assignments = TeachingSupervisionAssignment::query()
            ->with([
                'teacher.department',
                'team.members' => fn ($query) => $query
                    ->where('is_active', true)
                    ->whereIn('member_role', ['chair', 'member'])
                    ->orderBy('sort_order')
                    ->orderBy('id'),
                'submission.evaluations',
            ])
            ->where('cycle_id', $selectedCycle->id)
            ->where('status', 'assigned')
            ->get();

        $rows = $assignments
            ->map(fn (TeachingSupervisionAssignment $assignment) =>
                $this->trackingRow($assignment)
            )
            ->sort(function (array $left, array $right) {
                return $left['team_sort'] <=> $right['team_sort']
                    ?: $left['department_sort'] <=> $right['department_sort']
                    ?: $left['position_sort'] <=> $right['position_sort']
                    ?: strnatcasecmp($left['teacher_name'], $right['teacher_name']);
            })
            ->values();

        $filteredRows = $this->applyFilters($rows, $filters);
        $trackingPaginator = $this->paginateCollection($filteredRows, $request, 15);

        $departmentOptions = $rows
            ->filter(fn (array $row) => $row['department_id'])
            ->map(fn (array $row) => [
                'id' => $row['department_id'],
                'label' => $row['department_name'],
                'sort' => $row['department_sort'],
            ])
            ->unique('id')
            ->sortBy([
                ['sort', 'asc'],
                ['label', 'asc'],
            ])
            ->values()
            ->map(fn (array $item) => [
                'id' => $item['id'],
                'label' => $item['label'],
            ]);

        $teamOptions = $rows
            ->filter(fn (array $row) => $row['team_id'])
            ->map(fn (array $row) => [
                'id' => $row['team_id'],
                'label' => $row['team_name'],
                'sort' => $row['team_sort'],
            ])
            ->unique('id')
            ->sortBy('sort')
            ->values()
            ->map(fn (array $item) => [
                'id' => $item['id'],
                'label' => $item['label'],
            ]);

        return Inertia::render('TeachingSupervision/Tracking', [
            'cycles' => $cycleOptions,
            'selectedCycle' => [
                'id' => $selectedCycle->id,
                'name' => $selectedCycle->name,
                'status' => $selectedCycle->status,
                'status_label' => $selectedCycle->status_label,
                'academic_term_label' => $this->academicTermLabel($selectedCycle),
                'submission_end_date' => optional($selectedCycle->submission_end_date)
                    ->toDateString(),
                'evaluation_end_date' => optional($selectedCycle->evaluation_end_date)
                    ->toDateString(),
            ],
            'tracking' => [
                'summary' => $this->summaryPayload($rows),
                'team_progress' => $this->teamProgressPayload($selectedCycle, $rows),
                'rows' => $trackingPaginator,
                'filtered_count' => $filteredRows->count(),
            ],
            'filters' => $filters,
            'statusOptions' => $this->trackingStatusOptions(),
            'departmentOptions' => $departmentOptions,
            'teamOptions' => $teamOptions,
            'abilities' => $abilities,
        ]);
    }


    public function returnSubmission(
        Request $request,
        TeachingSupervisionSubmission $submission
    ) {
        $request->merge([
            'returned_reason' => trim((string) $request->input('returned_reason')),
        ]);

        $validated = $request->validate([
            'returned_reason' => ['required', 'string', 'min:5', 'max:1000'],
        ], [
            'returned_reason.required' => 'กรุณาระบุเหตุผลที่ส่งกลับให้ครูแก้ไข',
            'returned_reason.min' => 'เหตุผลที่ส่งกลับต้องมีอย่างน้อย 5 ตัวอักษร',
            'returned_reason.max' => 'เหตุผลที่ส่งกลับต้องไม่เกิน 1,000 ตัวอักษร',
        ]);

        DB::transaction(function () use ($submission, $validated, $request) {
            $lockedSubmission = TeachingSupervisionSubmission::query()
                ->with(['assignment.teacher'])
                ->lockForUpdate()
                ->findOrFail($submission->id);

            if (! in_array(
                $lockedSubmission->status,
                ['submitted', 'in_review'],
                true
            )) {
                throw ValidationException::withMessages([
                    'submission' => 'ส่งกลับแก้ไขได้เฉพาะข้อมูลที่ครูส่งแล้วและยังไม่สรุปผล',
                ]);
            }

            if ($lockedSubmission->approved_at || $lockedSubmission->released_at) {
                throw ValidationException::withMessages([
                    'submission' => 'ไม่สามารถส่งกลับได้ เนื่องจากรายการนี้รับรองหรือเผยแพร่ผลแล้ว',
                ]);
            }

            $evaluationStarted = $lockedSubmission->evaluations()
                ->whereIn('status', ['draft', 'submitted'])
                ->exists();

            if ($evaluationStarted) {
                throw ValidationException::withMessages([
                    'submission' => 'ไม่สามารถส่งกลับได้ เนื่องจากกรรมการเริ่มบันทึกแบบประเมินแล้ว',
                ]);
            }

            $lockedSubmission->forceFill([
                'status' => 'returned',
                'returned_at' => now(),
                'returned_by' => $request->user()->id,
                'returned_reason' => $validated['returned_reason'],
            ])->save();
        });

        return back()->with(
            'success',
            'ส่งข้อมูลกลับให้ครูแก้ไขเรียบร้อยแล้ว'
        );
    }

    private function trackingRow(TeachingSupervisionAssignment $assignment): array
    {
        $teacher = $assignment->teacher;
        $submission = $assignment->submission;
        $evaluations = $submission?->evaluations ?? collect();
        $activeEvaluators = $assignment->team?->members ?? collect();
        $evaluationStarted = $evaluations
            ->whereIn('status', ['draft', 'submitted'])
            ->isNotEmpty();

        $requiredEvaluations = $activeEvaluators->count();
        $submittedEvaluations = $evaluations
            ->where('status', 'submitted')
            ->count();
        $cancelledEvaluations = $evaluations
            ->where('status', 'cancelled')
            ->count();
        $completedEvaluations = min(
            $requiredEvaluations,
            $submittedEvaluations + $cancelledEvaluations
        );
        $remainingEvaluations = max(
            0,
            $requiredEvaluations - $completedEvaluations
        );

        $statusKey = $submission?->status ?: 'not_submitted';
        $statusMeta = $this->trackingStatuses()[$statusKey]
            ?? [
                'label' => $submission?->status_label ?: 'ไม่ระบุ',
                'group' => 'unknown',
            ];

        $position = $this->teacherPositionMeta($teacher?->position);
        $departmentName = trim(
            $teacher?->department?->name_th ?: 'ไม่ระบุแผนก'
        );

        $hasLessonPlan = (bool) (
            $submission?->lesson_plan_path
            || $submission?->lesson_plan_uploaded_at
        );
        $hasVideo = (bool) (
            $submission?->video_path
            || $submission?->video_url
            || $submission?->video_uploaded_at
        );

        return [
            'assignment_id' => $assignment->id,
            'teacher_id' => $teacher?->id,
            'teacher_name' => $teacher?->full_name ?: '-',
            'teacher_position' => $position['raw'] ?: $position['label'],
            'teacher_position_short' => $position['label'],
            'position_sort' => $position['sort'],

            'department_id' => $teacher?->department_id,
            'department_name' => $departmentName,
            'department_sort' => $teacher?->department_id
                ? 1000 + (int) $teacher->department_id
                : 9999,

            'team_id' => $assignment->team_id,
            'team_name' => $assignment->team?->name ?: '-',
            'team_sort' => (int) ($assignment->team?->sort_order ?? 9999),

            'status' => $statusKey,
            'status_label' => $statusMeta['label'],
            'status_group' => $statusMeta['group'],

            'submission_id' => $submission?->id,
            'has_submission' => (bool) $submission,
            'has_lesson_plan' => $hasLessonPlan,
            'has_video' => $hasVideo,
            'documents_complete' => $hasLessonPlan && $hasVideo,

            'required_evaluations_count' => $requiredEvaluations,
            'submitted_evaluations_count' => $submittedEvaluations,
            'cancelled_evaluations_count' => $cancelledEvaluations,
            'remaining_evaluations_count' => $remainingEvaluations,
            'evaluation_progress_percent' => $requiredEvaluations > 0
                ? (int) round(($completedEvaluations / $requiredEvaluations) * 100)
                : 0,
            'evaluation_complete' => $requiredEvaluations > 0
                && $remainingEvaluations === 0,

            'assigned_at' => optional($assignment->assigned_at)->toIso8601String(),
            'submitted_at' => optional($submission?->submitted_at)->toIso8601String(),
            'returned_at' => optional($submission?->returned_at)->toIso8601String(),
            'approved_at' => optional($submission?->approved_at)->toIso8601String(),
            'released_at' => optional($submission?->released_at)->toIso8601String(),
            'returned_reason' => $submission?->returned_reason,
            'evaluation_started' => $evaluationStarted,
            'can_return_submission' => (bool) $submission
                && in_array($statusKey, ['submitted', 'in_review'], true)
                && ! $evaluationStarted
                && ! $submission?->approved_at
                && ! $submission?->released_at,
            'return_blocked_reason' => $evaluationStarted
                ? 'กรรมการเริ่มประเมินแล้ว'
                : null,

            'search_text' => mb_strtolower(trim(implode(' ', array_filter([
                $teacher?->full_name,
                $position['raw'],
                $position['label'],
                $departmentName,
                $assignment->team?->name,
                $statusMeta['label'],
            ]))), 'UTF-8'),
        ];
    }

    private function applyFilters(Collection $rows, array $filters): Collection
    {
        $search = mb_strtolower(trim((string) ($filters['search'] ?? '')), 'UTF-8');

        return $rows
            ->filter(function (array $row) use ($filters, $search) {
                if ($search !== '' && !str_contains($row['search_text'], $search)) {
                    return false;
                }

                if (
                    !empty($filters['department_id'])
                    && (int) $row['department_id'] !== (int) $filters['department_id']
                ) {
                    return false;
                }

                if (
                    !empty($filters['team_id'])
                    && (int) $row['team_id'] !== (int) $filters['team_id']
                ) {
                    return false;
                }

                $statusFilter = $filters['status'] ?? null;

                if ($statusFilter) {
                    $matchesStatus = match ($statusFilter) {
                        'needs_action' => in_array(
                            $row['status'],
                            ['draft', 'returned'],
                            true
                        ),
                        'under_review_all' => in_array(
                            $row['status'],
                            ['submitted', 'in_review'],
                            true
                        ),
                        'completed_all' => in_array(
                            $row['status'],
                            ['evaluated', 'approved', 'released'],
                            true
                        ),
                        default => $row['status'] === $statusFilter,
                    };

                    if (!$matchesStatus) {
                        return false;
                    }
                }

                return true;
            })
            ->values();
    }

    private function summaryPayload(Collection $rows): array
    {
        $counts = collect(array_keys($this->trackingStatuses()))
            ->mapWithKeys(fn (string $status) => [
                $status => $rows->where('status', $status)->count(),
            ])
            ->all();

        $totalRequiredEvaluations = $rows->sum('required_evaluations_count');
        $totalSubmittedEvaluations = $rows->sum('submitted_evaluations_count');
        $totalCancelledEvaluations = $rows->sum('cancelled_evaluations_count');

        return [
            'total' => $rows->count(),
            'not_submitted' => $counts['not_submitted'] ?? 0,
            'draft' => $counts['draft'] ?? 0,
            'returned' => $counts['returned'] ?? 0,
            'waiting_review' => ($counts['submitted'] ?? 0)
                + ($counts['in_review'] ?? 0),
            'evaluation_complete' => ($counts['evaluated'] ?? 0)
                + ($counts['approved'] ?? 0)
                + ($counts['released'] ?? 0),
            'approved' => $counts['approved'] ?? 0,
            'released' => $counts['released'] ?? 0,
            'documents_complete' => $rows->where('documents_complete', true)->count(),
            'required_evaluations' => $totalRequiredEvaluations,
            'submitted_evaluations' => $totalSubmittedEvaluations,
            'cancelled_evaluations' => $totalCancelledEvaluations,
            'evaluation_progress_percent' => $totalRequiredEvaluations > 0
                ? (int) round((
                    min(
                        $totalRequiredEvaluations,
                        $totalSubmittedEvaluations + $totalCancelledEvaluations
                    ) / $totalRequiredEvaluations
                ) * 100)
                : 0,
            'status_counts' => $counts,
        ];
    }

    private function teamProgressPayload(
        TeachingSupervisionCycle $cycle,
        Collection $rows
    ): Collection {
        $teams = TeachingSupervisionTeam::query()
            ->where('cycle_id', $cycle->id)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return $teams
            ->map(function (TeachingSupervisionTeam $team) use ($rows) {
                $teamRows = $rows->where('team_id', $team->id)->values();
                $required = $teamRows->sum('required_evaluations_count');
                $completed = $teamRows->sum(function (array $row) {
                    return min(
                        $row['required_evaluations_count'],
                        $row['submitted_evaluations_count']
                            + $row['cancelled_evaluations_count']
                    );
                });

                return [
                    'id' => $team->id,
                    'name' => $team->name,
                    'is_active' => (bool) $team->is_active,
                    'teachers_count' => $teamRows->count(),
                    'not_submitted_count' => $teamRows
                        ->where('status', 'not_submitted')
                        ->count(),
                    'needs_action_count' => $teamRows
                        ->whereIn('status', ['draft', 'returned'])
                        ->count(),
                    'under_review_count' => $teamRows
                        ->whereIn('status', ['submitted', 'in_review'])
                        ->count(),
                    'completed_count' => $teamRows
                        ->whereIn('status', ['evaluated', 'approved', 'released'])
                        ->count(),
                    'released_count' => $teamRows
                        ->where('status', 'released')
                        ->count(),
                    'evaluation_progress_percent' => $required > 0
                        ? (int) round(($completed / $required) * 100)
                        : 0,
                ];
            })
            ->values();
    }

    private function paginateCollection(
        Collection $items,
        Request $request,
        int $perPage
    ): LengthAwarePaginator {
        $page = LengthAwarePaginator::resolveCurrentPage();

        return new LengthAwarePaginator(
            $items->forPage($page, $perPage)->values(),
            $items->count(),
            $perPage,
            $page,
            [
                'path' => $request->url(),
                'query' => $request->query(),
            ]
        );
    }

    private function trackingStatusOptions(): Collection
    {
        return collect($this->trackingStatuses())
            ->reject(fn (array $meta) => (bool) ($meta['virtual'] ?? false))
            ->map(fn (array $meta, string $value) => [
                'value' => $value,
                'label' => $meta['label'],
                'group' => $meta['group'],
            ])
            ->values();
    }

    private function trackingStatuses(): array
    {
        $submissionStatuses = config(
            'smartcare.teaching_supervision.submission_statuses',
            []
        );

        $statuses = [
            'not_submitted' => [
                'label' => 'ยังไม่เริ่มส่งข้อมูล',
                'group' => 'not_started',
            ],
        ];

        foreach ($submissionStatuses as $key => $meta) {
            $statuses[$key] = [
                'label' => $meta['label'] ?? $key,
                'group' => match ($key) {
                    'draft', 'returned' => 'needs_action',
                    'submitted', 'in_review' => 'under_review',
                    'evaluated', 'approved', 'released' => 'completed',
                    default => 'unknown',
                },
            ];
        }

        $statuses['needs_action'] = [
            'label' => 'ร่างหรือส่งกลับให้แก้ไข',
            'group' => 'needs_action',
            'virtual' => true,
        ];
        $statuses['under_review_all'] = [
            'label' => 'ส่งแล้วหรืออยู่ระหว่างประเมิน',
            'group' => 'under_review',
            'virtual' => true,
        ];
        $statuses['completed_all'] = [
            'label' => 'ประเมินครบ รับรอง หรือเผยแพร่แล้ว',
            'group' => 'completed',
            'virtual' => true,
        ];

        return $statuses;
    }

    private function teacherPositionMeta(?string $position): array
    {
        $normalized = preg_replace('/\s+/u', ' ', trim((string) $position));

        $knownPositions = [
            'ครู คศ.4' => ['label' => 'ครู คศ.4', 'sort' => 30],
            'ครู วิทยฐานะ ครูเชี่ยวชาญ' => ['label' => 'ครู คศ.4', 'sort' => 30],
            'ครู คศ.3' => ['label' => 'ครู คศ.3', 'sort' => 40],
            'ครู วิทยฐานะ ครูชำนาญการพิเศษ' => ['label' => 'ครู คศ.3', 'sort' => 40],
            'ครู คศ.2' => ['label' => 'ครู คศ.2', 'sort' => 50],
            'ครู วิทยฐานะ ครูชำนาญการ' => ['label' => 'ครู คศ.2', 'sort' => 50],
            'ครู คศ.1' => ['label' => 'ครู คศ.1', 'sort' => 60],
            'ครู' => ['label' => 'ครู', 'sort' => 60],
            'ครูผู้ช่วย' => ['label' => 'ครูผู้ช่วย', 'sort' => 70],
            'พนักงานบริหารทั่วไป(ครู)' => [
                'label' => 'พนักงานบริหารทั่วไป(ครู)',
                'sort' => 80,
            ],
            'พนักงานราชการครู' => ['label' => 'พนักงานราชการครู', 'sort' => 80],
            'พนักงานราชการ (ครู)' => ['label' => 'พนักงานราชการ (ครู)', 'sort' => 80],
            'ครูพิเศษสอน' => ['label' => 'ครูพิเศษสอน', 'sort' => 90],
        ];

        $meta = $knownPositions[$normalized] ?? [
            'label' => $normalized ?: 'ไม่ระบุตำแหน่ง',
            'sort' => 900,
        ];

        return [
            'label' => $meta['label'],
            'raw' => $normalized ?: null,
            'sort' => $meta['sort'],
        ];
    }

    private function cycleLabel(TeachingSupervisionCycle $cycle): string
    {
        return trim($cycle->name . ' · ' . $this->academicTermLabel($cycle));
    }

    private function academicTermLabel(TeachingSupervisionCycle $cycle): string
    {
        $term = $cycle->academicTerm;

        if (!$term) {
            return 'ไม่ระบุภาคเรียน';
        }

        $termLabel = (int) $term->term === 3
            ? 'ภาคฤดูร้อน'
            : 'ภาคเรียนที่ ' . $term->term;

        return $termLabel . '/' . ($term->academicYear?->name_th ?? '-');
    }
}
