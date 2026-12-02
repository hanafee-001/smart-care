<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Teacher;
use App\Models\TeachingSupervisionAssignment;
use App\Models\TeachingSupervisionCycle;
use App\Models\TeachingSupervisionTeam;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class TeachingSupervisionAssignmentController extends Controller
{
    public function index(Request $request)
    {
        $validated = $request->validate([
            'cycle_id' => [
                'nullable',
                'integer',
                'exists:teaching_supervision_cycles,id',
            ],
        ]);

        $cycles = TeachingSupervisionCycle::query()
            ->with('academicTerm.academicYear')
            ->withCount([
                'teams',
                'assignments as active_assignments_count' => fn ($query) => $query
                    ->where('status', 'assigned'),
            ])
            ->latest('id')
            ->get();

        $selectedCycleId = $validated['cycle_id'] ?? null;

        if (!$selectedCycleId) {
            $selectedCycleId = $cycles
                ->first(fn (TeachingSupervisionCycle $cycle) =>
                    in_array($cycle->status, ['draft', 'submission_open'], true)
                )?->id
                ?? $cycles->first()?->id;
        }

        $selectedCycle = null;

        if ($selectedCycleId) {
            $selectedCycle = TeachingSupervisionCycle::query()
                ->with([
                    'academicTerm.academicYear',
                    'teams' => fn ($query) => $query
                        ->with([
                            'members' => fn ($memberQuery) => $memberQuery
                                ->where('is_active', true)
                                ->with('user')
                                ->orderBy('sort_order')
                                ->orderBy('id'),
                        ])
                        ->withCount([
                            'assignments as active_assignments_count' => fn ($assignmentQuery) =>
                                $assignmentQuery->where('status', 'assigned'),
                        ])
                        ->orderBy('sort_order')
                        ->orderBy('id'),
                ])
                ->find($selectedCycleId);
        }

        $cycleOptions = $cycles
            ->map(fn (TeachingSupervisionCycle $cycle) => [
                'id' => $cycle->id,
                'label' => $this->cycleLabel($cycle),
                'status' => $cycle->status,
                'status_label' => $cycle->status_label,
                'teams_count' => (int) $cycle->teams_count,
                'assignments_count' => (int) $cycle->active_assignments_count,
            ])
            ->values();

        return Inertia::render('TeachingSupervision/Assignments', [
            'cycles' => $cycleOptions,
            'selectedCycle' => $selectedCycle
                ? $this->selectedCyclePayload($selectedCycle)
                : null,
        ]);
    }

    public function storeBulk(
        Request $request,
        TeachingSupervisionCycle $teachingSupervisionCycle
    ) {
        $this->ensureCycleAssignmentsManageable($teachingSupervisionCycle);

        $validated = $request->validate([
            'team_id' => [
                'required',
                'integer',
                Rule::exists('teaching_supervision_teams', 'id')
                    ->where(fn ($query) => $query
                        ->where('cycle_id', $teachingSupervisionCycle->id)),
            ],
            'teacher_ids' => ['required', 'array', 'min:1'],
            'teacher_ids.*' => [
                'required',
                'integer',
                'distinct',
                'exists:teachers,id',
            ],
        ], [
            'team_id.required' => 'กรุณาเลือกชุดคณะกรรมการ',
            'team_id.exists' => 'ไม่พบชุดคณะกรรมการในรอบนิเทศนี้',
            'teacher_ids.required' => 'กรุณาเลือกครูอย่างน้อย 1 คน',
            'teacher_ids.array' => 'รูปแบบรายชื่อครูไม่ถูกต้อง',
            'teacher_ids.min' => 'กรุณาเลือกครูอย่างน้อย 1 คน',
            'teacher_ids.*.distinct' => 'มีรายชื่อครูซ้ำในรายการที่เลือก',
            'teacher_ids.*.exists' => 'ไม่พบข้อมูลครูที่เลือก',
        ]);

        $team = TeachingSupervisionTeam::query()
            ->with([
                'members' => fn ($query) => $query
                    ->where('is_active', true)
                    ->with('user'),
            ])
            ->where('cycle_id', $teachingSupervisionCycle->id)
            ->findOrFail($validated['team_id']);

        $this->ensureTeamReadyForAssignments($team);

        $teacherIds = collect($validated['teacher_ids'])
            ->map(fn ($teacherId) => (int) $teacherId)
            ->unique()
            ->values();

        $teachers = Teacher::query()
            ->with(['department', 'user'])
            ->whereIn('id', $teacherIds)
            ->where('is_active', true)
            ->get()
            ->keyBy('id');

        if ($teachers->count() !== $teacherIds->count()) {
            throw ValidationException::withMessages([
                'teacher_ids' => 'มีครูบางรายการที่ปิดใช้งานหรือไม่สามารถจัดสรรได้',
            ]);
        }

        $evaluatorUserIds = $this->teamEvaluatorUserIds($team);

        foreach ($teachers as $teacher) {
            if ($teacher->user_id && $evaluatorUserIds->contains((int) $teacher->user_id)) {
                throw ValidationException::withMessages([
                    'teacher_ids' => "ไม่สามารถจัด {$teacher->full_name} ให้ {$team->name} ได้ เนื่องจากเป็นผู้ประเมินอยู่ในชุดนี้",
                ]);
            }
        }

        $existingAssignments = TeachingSupervisionAssignment::query()
            ->with('submission')
            ->where('cycle_id', $teachingSupervisionCycle->id)
            ->whereIn('teacher_id', $teacherIds)
            ->get()
            ->keyBy('teacher_id');

        foreach ($teacherIds as $teacherId) {
            $assignment = $existingAssignments->get($teacherId);

            if (
                $assignment?->submission &&
                (
                    $assignment->status !== 'assigned' ||
                    (int) $assignment->team_id !== (int) $team->id
                )
            ) {
                $teacherName = $teachers->get($teacherId)?->full_name ?: 'ครูที่เลือก';

                throw ValidationException::withMessages([
                    'teacher_ids' => "ไม่สามารถย้ายหรือคืนการจัดสรรของ {$teacherName} ได้ เนื่องจากส่งข้อมูลรับการนิเทศแล้ว",
                ]);
            }
        }

        $createdCount = 0;
        $movedCount = 0;
        $restoredCount = 0;
        $unchangedCount = 0;

        DB::transaction(function () use (
            $request,
            $teachingSupervisionCycle,
            $team,
            $teacherIds,
            $existingAssignments,
            &$createdCount,
            &$movedCount,
            &$restoredCount,
            &$unchangedCount
        ) {
            foreach ($teacherIds as $teacherId) {
                $assignment = $existingAssignments->get($teacherId);

                if (!$assignment) {
                    TeachingSupervisionAssignment::create([
                        'cycle_id' => $teachingSupervisionCycle->id,
                        'teacher_id' => $teacherId,
                        'team_id' => $team->id,
                        'status' => 'assigned',
                        'assigned_by' => $request->user()->id,
                        'assigned_at' => now(),
                    ]);

                    $createdCount++;
                    continue;
                }

                if (
                    $assignment->status === 'assigned' &&
                    (int) $assignment->team_id === (int) $team->id
                ) {
                    $unchangedCount++;
                    continue;
                }

                $wasCancelled = $assignment->status === 'cancelled';
                $wasDifferentTeam = (int) $assignment->team_id !== (int) $team->id;

                $assignment->update([
                    'team_id' => $team->id,
                    'status' => 'assigned',
                    'assigned_by' => $request->user()->id,
                    'assigned_at' => now(),
                ]);

                if ($wasCancelled) {
                    $restoredCount++;
                } elseif ($wasDifferentTeam) {
                    $movedCount++;
                } else {
                    $unchangedCount++;
                }
            }
        });

        $summary = collect([
            $createdCount ? "จัดสรรใหม่ {$createdCount} คน" : null,
            $movedCount ? "ย้ายชุด {$movedCount} คน" : null,
            $restoredCount ? "คืนการจัดสรร {$restoredCount} คน" : null,
            $unchangedCount ? "อยู่ในชุดเดิม {$unchangedCount} คน" : null,
        ])->filter()->implode(' · ');

        return back()->with(
            'success',
            $summary ?: 'บันทึกการจัดสรรครูเรียบร้อยแล้ว'
        );
    }

    public function move(
        Request $request,
        TeachingSupervisionAssignment $teachingSupervisionAssignment
    ) {
        $teachingSupervisionAssignment->load([
            'cycle',
            'teacher.user',
            'submission',
        ]);

        $this->ensureCycleAssignmentsManageable($teachingSupervisionAssignment->cycle);

        if ($teachingSupervisionAssignment->status !== 'assigned') {
            throw ValidationException::withMessages([
                'team_id' => 'รายการนี้ถูกยกเลิกการจัดสรรแล้ว กรุณาจัดสรรใหม่จากรายชื่อครูที่ยังไม่ได้จัดสรร',
            ]);
        }

        if ($teachingSupervisionAssignment->submission) {
            return back()->with(
                'error',
                'ไม่สามารถย้ายชุดได้ เนื่องจากครูส่งข้อมูลรับการนิเทศแล้ว'
            );
        }

        $validated = $request->validate([
            'team_id' => [
                'required',
                'integer',
                Rule::exists('teaching_supervision_teams', 'id')
                    ->where(fn ($query) => $query->where(
                        'cycle_id',
                        $teachingSupervisionAssignment->cycle_id
                    )),
            ],
        ], [
            'team_id.required' => 'กรุณาเลือกชุดคณะกรรมการปลายทาง',
            'team_id.exists' => 'ไม่พบชุดคณะกรรมการปลายทางในรอบนี้',
        ]);

        if ((int) $validated['team_id'] === (int) $teachingSupervisionAssignment->team_id) {
            return back();
        }

        $targetTeam = TeachingSupervisionTeam::query()
            ->with([
                'members' => fn ($query) => $query
                    ->where('is_active', true)
                    ->with('user'),
            ])
            ->where('cycle_id', $teachingSupervisionAssignment->cycle_id)
            ->findOrFail($validated['team_id']);

        $this->ensureTeamReadyForAssignments($targetTeam);

        $teacher = $teachingSupervisionAssignment->teacher;
        $evaluatorUserIds = $this->teamEvaluatorUserIds($targetTeam);

        if ($teacher?->user_id && $evaluatorUserIds->contains((int) $teacher->user_id)) {
            throw ValidationException::withMessages([
                'team_id' => "ไม่สามารถย้าย {$teacher->full_name} ให้ {$targetTeam->name} ได้ เนื่องจากเป็นผู้ประเมินอยู่ในชุดนี้",
            ]);
        }

        $teachingSupervisionAssignment->update([
            'team_id' => $targetTeam->id,
            'assigned_by' => $request->user()->id,
            'assigned_at' => now(),
        ]);

        return back()->with('success', 'ย้ายครูไปยังชุดคณะกรรมการใหม่เรียบร้อยแล้ว');
    }

    public function cancel(
        Request $request,
        TeachingSupervisionAssignment $teachingSupervisionAssignment
    ) {
        $teachingSupervisionAssignment->load(['cycle', 'submission']);

        $this->ensureCycleAssignmentsManageable($teachingSupervisionAssignment->cycle);

        if ($teachingSupervisionAssignment->status !== 'assigned') {
            return back();
        }

        if ($teachingSupervisionAssignment->submission) {
            return back()->with(
                'error',
                'ไม่สามารถยกเลิกการจัดสรรได้ เนื่องจากครูส่งข้อมูลรับการนิเทศแล้ว'
            );
        }

        $teachingSupervisionAssignment->update([
            'status' => 'cancelled',
        ]);

        return back()->with('success', 'ยกเลิกการจัดสรรครูเรียบร้อยแล้ว');
    }

    private function selectedCyclePayload(TeachingSupervisionCycle $cycle): array
    {
        $assignments = TeachingSupervisionAssignment::query()
            ->with([
                'team',
                'submission',
            ])
            ->where('cycle_id', $cycle->id)
            ->get()
            ->keyBy('teacher_id');

        $teachers = Teacher::query()
            ->with(['department', 'user'])
            ->where('is_active', true)
            ->get()
            ->map(function (Teacher $teacher) use ($assignments) {
                $position = $this->teacherPositionMeta($teacher->position);
                $assignment = $assignments->get($teacher->id);
                $activeAssignment = $assignment?->status === 'assigned'
                    ? $assignment
                    : null;

                $departmentName = trim(
                    $teacher->department?->name_th ?: 'ไม่ระบุแผนก'
                );

                return [
                    'id' => $teacher->id,
                    'user_id' => $teacher->user_id,
                    'name' => $teacher->full_name,
                    'department_id' => $teacher->department_id,
                    'department_name' => $departmentName,
                    'department_sort' => $teacher->department_id
                        ? 1000 + (int) $teacher->department_id
                        : 9999,
                    'position_value' => $position['raw'],
                    'position_label' => $position['label'],
                    'position_sort' => $position['sort'],
                    'position_key' => $position['key'],
                    'has_account' => (bool) $teacher->user_id,
                    'search_text' => trim(implode(' ', array_filter([
                        $teacher->full_name,
                        $position['raw'],
                        $position['label'],
                        $departmentName,
                    ]))),
                    'assignment' => $assignment
                        ? [
                            'id' => $assignment->id,
                            'team_id' => $assignment->team_id,
                            'team_name' => $assignment->team?->name,
                            'status' => $assignment->status,
                            'status_label' => $assignment->status_label,
                            'is_active' => (bool) $activeAssignment,
                            'has_submission' => (bool) $assignment->submission,
                            'submission_status' => $assignment->submission?->status,
                            'assigned_at' => optional($assignment->assigned_at)
                                ->toIso8601String(),
                        ]
                        : null,
                ];
            })
            ->sort(function (array $left, array $right) {
                return $left['department_sort'] <=> $right['department_sort']
                    ?: $left['position_sort'] <=> $right['position_sort']
                    ?: strnatcasecmp($left['name'], $right['name']);
            })
            ->values();

        $teams = $cycle->teams
            ->map(function (TeachingSupervisionTeam $team) {
                $activeMembers = $team->members->where('is_active', true);
                $evaluators = $activeMembers
                    ->whereIn('member_role', ['chair', 'member']);
                $chair = $activeMembers
                    ->firstWhere('member_role', 'chair');

                return [
                    'id' => $team->id,
                    'name' => $team->name,
                    'description' => $team->description,
                    'sort_order' => (int) $team->sort_order,
                    'is_active' => (bool) $team->is_active,
                    'assignments_count' => (int) ($team->active_assignments_count ?? 0),
                    'has_chair' => (bool) $chair,
                    'chair_name' => $chair?->user?->name,
                    'evaluators_count' => $evaluators->count(),
                    'evaluator_user_ids' => $evaluators
                        ->pluck('user_id')
                        ->filter()
                        ->map(fn ($userId) => (int) $userId)
                        ->values(),
                    'evaluator_names' => $evaluators
                        ->map(fn ($member) => $member->user?->name)
                        ->filter()
                        ->values(),
                    'can_receive_assignments' => (bool) $team->is_active
                        && (bool) $chair
                        && $evaluators->isNotEmpty(),
                ];
            })
            ->values();

        $assignedCount = $teachers
            ->filter(fn (array $teacher) =>
                (bool) data_get($teacher, 'assignment.is_active')
            )
            ->count();

        $withoutAccountCount = $teachers
            ->where('has_account', false)
            ->count();

        return [
            'id' => $cycle->id,
            'name' => $cycle->name,
            'status' => $cycle->status,
            'status_label' => $cycle->status_label,
            'academic_term_label' => $this->academicTermLabel($cycle),
            'can_manage_assignments' => in_array(
                $cycle->status,
                ['draft', 'submission_open'],
                true
            ),
            'teachers_count' => $teachers->count(),
            'assigned_count' => $assignedCount,
            'unassigned_count' => $teachers->count() - $assignedCount,
            'without_account_count' => $withoutAccountCount,
            'teams' => $teams,
            'teachers' => $teachers,
        ];
    }

    private function ensureCycleAssignmentsManageable(TeachingSupervisionCycle $cycle): void
    {
        if (!in_array($cycle->status, ['draft', 'submission_open'], true)) {
            throw ValidationException::withMessages([
                'cycle_id' => 'จัดสรรหรือย้ายครูได้เฉพาะรอบสถานะร่างหรือเปิดรับข้อมูลเท่านั้น',
            ]);
        }
    }

    private function ensureTeamReadyForAssignments(TeachingSupervisionTeam $team): void
    {
        if (!$team->is_active) {
            throw ValidationException::withMessages([
                'team_id' => 'ชุดคณะกรรมการที่เลือกถูกปิดใช้งาน',
            ]);
        }

        $activeMembers = $team->members->where('is_active', true);
        $hasChair = $activeMembers->contains(
            fn ($member) => $member->member_role === 'chair'
        );
        $hasEvaluator = $activeMembers->contains(
            fn ($member) => in_array($member->member_role, ['chair', 'member'], true)
        );

        if (!$hasChair) {
            throw ValidationException::withMessages([
                'team_id' => 'ชุดคณะกรรมการที่เลือกยังไม่มีประธานกรรมการ',
            ]);
        }

        if (!$hasEvaluator) {
            throw ValidationException::withMessages([
                'team_id' => 'ชุดคณะกรรมการที่เลือกยังไม่มีผู้ประเมิน',
            ]);
        }
    }

    private function teamEvaluatorUserIds(TeachingSupervisionTeam $team)
    {
        return $team->members
            ->where('is_active', true)
            ->whereIn('member_role', ['chair', 'member'])
            ->pluck('user_id')
            ->filter()
            ->map(fn ($userId) => (int) $userId)
            ->values();
    }

    private function teacherPositionMeta(?string $position): array
    {
        $normalized = preg_replace('/\s+/u', ' ', trim((string) $position));

        $knownPositions = [
            'ครู คศ.4' => [
                'label' => 'ครู คศ.4',
                'sort' => 30,
            ],
            'ครู วิทยฐานะ ครูเชี่ยวชาญ' => [
                'label' => 'ครู คศ.4',
                'sort' => 30,
            ],
            'ครู คศ.3' => [
                'label' => 'ครู คศ.3',
                'sort' => 40,
            ],
            'ครู วิทยฐานะ ครูชำนาญการพิเศษ' => [
                'label' => 'ครู คศ.3',
                'sort' => 40,
            ],
            'ครู คศ.2' => [
                'label' => 'ครู คศ.2',
                'sort' => 50,
            ],
            'ครู วิทยฐานะ ครูชำนาญการ' => [
                'label' => 'ครู คศ.2',
                'sort' => 50,
            ],
            'ครู คศ.1' => [
                'label' => 'ครู คศ.1',
                'sort' => 60,
            ],
            'ครู' => [
                'label' => 'ครู',
                'sort' => 60,
            ],
            'ครูผู้ช่วย' => [
                'label' => 'ครูผู้ช่วย',
                'sort' => 70,
            ],
            'พนักงานบริหารทั่วไป(ครู)' => [
                'label' => 'พนักงานบริหารทั่วไป(ครู)',
                'sort' => 80,
            ],
            'พนักงานราชการครู' => [
                'label' => 'พนักงานราชการครู',
                'sort' => 80,
            ],
            'พนักงานราชการ (ครู)' => [
                'label' => 'พนักงานราชการ (ครู)',
                'sort' => 80,
            ],
            'ครูพิเศษสอน' => [
                'label' => 'ครูพิเศษสอน',
                'sort' => 90,
            ],
        ];

        $meta = $knownPositions[$normalized] ?? [
            'label' => $normalized ?: 'ไม่ระบุตำแหน่ง',
            'sort' => 900,
        ];

        return [
            'key' => md5($normalized ?: 'none'),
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
