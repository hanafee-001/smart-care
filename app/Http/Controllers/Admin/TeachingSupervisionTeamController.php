<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\TeachingSupervisionCycle;
use App\Models\TeachingSupervisionTeam;
use App\Models\TeachingSupervisionTeamMember;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class TeachingSupervisionTeamController extends Controller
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
            ->withCount('teams')
            ->latest('id')
            ->get();

        $selectedCycleId = $validated['cycle_id'] ?? null;

        if (!$selectedCycleId) {
            $selectedCycleId = $cycles
                ->first(fn(TeachingSupervisionCycle $cycle) => $cycle->status === 'draft')
                ?->id
                ?? $cycles->first()?->id;
        }

        $selectedCycle = null;

        if ($selectedCycleId) {
            $selectedCycle = TeachingSupervisionCycle::query()
                ->with([
                    'academicTerm.academicYear',
                    'teams' => fn($query) => $query
                        ->withCount('assignments')
                        ->orderBy('sort_order')
                        ->orderBy('id'),
                    'teams.members' => fn($query) => $query
                        ->with([
                            'user.roles',
                            'user.teacher.department',
                            'user.executive.position',
                            'user.executive.division',
                        ])
                        ->orderByDesc('is_active')
                        ->orderBy('sort_order')
                        ->orderBy('id'),
                ])
                ->find($selectedCycleId);
        }

        $cycleOptions = $cycles
            ->map(fn(TeachingSupervisionCycle $cycle) => [
                'id' => $cycle->id,
                'label' => $this->cycleLabel($cycle),
                'status' => $cycle->status,
                'status_label' => $cycle->status_label,
                'teams_count' => (int) $cycle->teams_count,
            ])
            ->values();

        return Inertia::render('TeachingSupervision/Teams', [
            'cycles' => $cycleOptions,
            'selectedCycle' => $selectedCycle
                ? $this->selectedCyclePayload($selectedCycle)
                : null,
            'eligibleUsers' => $this->eligibleUserOptions(),
            'memberRoleOptions' => $this->memberRoleOptions(),
        ]);
    }

    public function storeTeam(
        Request $request,
        TeachingSupervisionCycle $teachingSupervisionCycle
    ) {
        if ($response = $this->ensureCycleManageable($teachingSupervisionCycle)) {
            return $response;
        }

        $validated = $this->validateTeam($request, $teachingSupervisionCycle);
        $validated['is_active'] = $request->boolean('is_active');
        $validated['sort_order'] = ((int) $teachingSupervisionCycle
            ->teams()
            ->max('sort_order')) + 10;

        $teachingSupervisionCycle->teams()->create($validated);

        return back()->with('success', 'เพิ่มชุดคณะกรรมการเรียบร้อยแล้ว');
    }

    public function updateTeam(
        Request $request,
        TeachingSupervisionTeam $teachingSupervisionTeam
    ) {
        $teachingSupervisionTeam->load('cycle');

        if ($response = $this->ensureCycleManageable($teachingSupervisionTeam->cycle)) {
            return $response;
        }

        $validated = $this->validateTeam(
            $request,
            $teachingSupervisionTeam->cycle,
            $teachingSupervisionTeam
        );
        $validated['is_active'] = $request->boolean('is_active');

        $teachingSupervisionTeam->update($validated);

        return back()->with('success', 'แก้ไขชุดคณะกรรมการเรียบร้อยแล้ว');
    }

    public function destroyTeam(TeachingSupervisionTeam $teachingSupervisionTeam)
    {
        $teachingSupervisionTeam->load('cycle');

        if ($teachingSupervisionTeam->cycle->status !== 'draft') {
            return back()->with(
                'error',
                'ลบชุดคณะกรรมการได้เฉพาะรอบที่ยังเป็นสถานะร่าง'
            );
        }

        if ($teachingSupervisionTeam->assignments()->exists()) {
            return back()->with(
                'error',
                'ไม่สามารถลบชุดนี้ได้ เนื่องจากมีครูถูกจัดสรรให้ชุดแล้ว'
            );
        }

        if (
            $teachingSupervisionTeam->members()
            ->whereHas('evaluations')
            ->exists()
        ) {
            return back()->with(
                'error',
                'ไม่สามารถลบชุดนี้ได้ เนื่องจากมีข้อมูลการประเมินอ้างอิงอยู่'
            );
        }

        $cycleId = $teachingSupervisionTeam->cycle_id;
        $teachingSupervisionTeam->delete();
        $this->normalizeTeamOrder($cycleId);

        return back()->with('success', 'ลบชุดคณะกรรมการเรียบร้อยแล้ว');
    }

    public function moveTeam(
        Request $request,
        TeachingSupervisionTeam $teachingSupervisionTeam
    ) {
        $teachingSupervisionTeam->load('cycle');

        if ($response = $this->ensureCycleManageable($teachingSupervisionTeam->cycle)) {
            return $response;
        }

        $validated = $request->validate([
            'direction' => ['required', Rule::in(['up', 'down'])],
        ]);

        $this->normalizeTeamOrder($teachingSupervisionTeam->cycle_id);
        $teachingSupervisionTeam->refresh();

        $operator = $validated['direction'] === 'up' ? '<' : '>';
        $orderDirection = $validated['direction'] === 'up' ? 'desc' : 'asc';

        $adjacentTeam = TeachingSupervisionTeam::query()
            ->where('cycle_id', $teachingSupervisionTeam->cycle_id)
            ->where('sort_order', $operator, $teachingSupervisionTeam->sort_order)
            ->orderBy('sort_order', $orderDirection)
            ->orderBy('id', $orderDirection)
            ->first();

        if (!$adjacentTeam) {
            return back();
        }

        DB::transaction(function () use ($teachingSupervisionTeam, $adjacentTeam) {
            $currentOrder = $teachingSupervisionTeam->sort_order;

            $teachingSupervisionTeam->update([
                'sort_order' => $adjacentTeam->sort_order,
            ]);

            $adjacentTeam->update([
                'sort_order' => $currentOrder,
            ]);
        });

        return back()->with('success', 'เปลี่ยนลำดับชุดคณะกรรมการเรียบร้อยแล้ว');
    }

    public function storeMember(
        Request $request,
        TeachingSupervisionTeam $teachingSupervisionTeam
    ) {
        $teachingSupervisionTeam->load('cycle');

        if ($response = $this->ensureCycleManageable($teachingSupervisionTeam->cycle)) {
            return $response;
        }

        $validated = $request->validate([
            'members' => ['required', 'array', 'min:1'],
            'members.*.user_id' => [
                'required',
                'integer',
                'distinct',
                'exists:users,id',
            ],
            'members.*.member_role' => [
                'required',
                'string',
                Rule::in(array_keys($this->memberRoles())),
            ],
        ], [
            'members.required' => 'กรุณาเลือกบุคลากรอย่างน้อย 1 คน',
            'members.array' => 'รูปแบบข้อมูลสมาชิกไม่ถูกต้อง',
            'members.min' => 'กรุณาเลือกบุคลากรอย่างน้อย 1 คน',
            'members.*.user_id.required' => 'กรุณาเลือกบุคลากร',
            'members.*.user_id.distinct' => 'มีบุคลากรซ้ำในรายการที่เลือก',
            'members.*.user_id.exists' => 'ไม่พบบุคลากรที่เลือก',
            'members.*.member_role.required' => 'กรุณากำหนดตำแหน่งในชุดให้ครบทุกคน',
            'members.*.member_role.in' => 'ตำแหน่งในชุดคณะกรรมการไม่ถูกต้อง',
        ]);

        $members = collect($validated['members'])
            ->map(fn(array $member) => [
                'user_id' => (int) $member['user_id'],
                'member_role' => $member['member_role'],
            ])
            ->values();

        foreach (['chair', 'secretary'] as $exclusiveRole) {
            if ($members->where('member_role', $exclusiveRole)->count() > 1) {
                $roleLabel = $this->memberRoles()[$exclusiveRole]['label'] ?? $exclusiveRole;

                throw ValidationException::withMessages([
                    'members' => "ในหนึ่งชุดกำหนด {$roleLabel} ได้เพียง 1 คน",
                ]);
            }

            $incomingRoleExists = $members
                ->contains(fn(array $member) => $member['member_role'] === $exclusiveRole);

            if (
                $incomingRoleExists &&
                $teachingSupervisionTeam->members()
                ->where('is_active', true)
                ->where('member_role', $exclusiveRole)
                ->exists()
            ) {
                $roleLabel = $this->memberRoles()[$exclusiveRole]['label'] ?? $exclusiveRole;

                throw ValidationException::withMessages([
                    'members' => "ชุดคณะกรรมการนี้มี {$roleLabel} อยู่แล้ว",
                ]);
            }
        }

        $userIds = $members->pluck('user_id')->all();

        $users = User::query()
            ->with([
                'teacher.department',
                'executive.position',
                'executive.division',
            ])
            ->whereIn('id', $userIds)
            ->where(function ($query) {
                $query
                    ->whereHas('executive', fn($executiveQuery) => $executiveQuery
                        ->where('is_active', true))
                    ->orWhereHas('teacher', fn($teacherQuery) => $teacherQuery
                        ->where('is_active', true));
            })
            ->get()
            ->keyBy('id');

        if ($users->count() !== count($userIds)) {
            throw ValidationException::withMessages([
                'members' => 'มีบุคลากรบางรายการที่ไม่ใช่ผู้บริหารหรือครูที่เปิดใช้งานอยู่',
            ]);
        }

        $existingMembers = $teachingSupervisionTeam->members()
            ->whereIn('user_id', $userIds)
            ->get()
            ->keyBy('user_id');

        foreach ($members as $memberData) {
            $existingMember = $existingMembers->get($memberData['user_id']);

            if ($existingMember?->is_active) {
                $userName = $users->get($memberData['user_id'])?->name ?: 'บุคลากรที่เลือก';

                throw ValidationException::withMessages([
                    'members' => "{$userName} อยู่ในชุดคณะกรรมการนี้แล้ว",
                ]);
            }

            if ($existingMember && $existingMember->evaluations()->exists()) {
                $userName = $users->get($memberData['user_id'])?->name ?: 'บุคลากรที่เลือก';

                throw ValidationException::withMessages([
                    'members' => "ไม่สามารถนำ {$userName} กลับมาใช้ได้ เนื่องจากมีประวัติการประเมินอ้างอิงอยู่",
                ]);
            }
        }

        DB::transaction(function () use (
            $teachingSupervisionTeam,
            $members,
            $existingMembers,
            $request
        ) {
            foreach ($members as $memberData) {
                $existingMember = $existingMembers->get($memberData['user_id']);

                $data = [
                    'member_role' => $memberData['member_role'],
                    'sort_order' => 0,
                    'is_active' => true,
                    'appointed_at' => now(),
                    'appointed_by' => $request->user()->id,
                    'removed_at' => null,
                    'removed_by' => null,
                    'removal_reason' => null,
                ];

                if ($existingMember) {
                    $existingMember->update($data);
                    continue;
                }

                $teachingSupervisionTeam->members()->create([
                    ...$data,
                    'user_id' => $memberData['user_id'],
                ]);
            }

            $this->normalizeMemberOrder($teachingSupervisionTeam->id);
        });

        $count = $members->count();

        return back()->with(
            'success',
            "เพิ่มสมาชิกคณะกรรมการ {$count} คนเรียบร้อยแล้ว"
        );
    }

    public function updateMember(
        Request $request,
        TeachingSupervisionTeamMember $teachingSupervisionTeamMember
    ) {
        $teachingSupervisionTeamMember->load('team.cycle');

        if ($response = $this->ensureCycleManageable(
            $teachingSupervisionTeamMember->team->cycle
        )) {
            return $response;
        }

        if (!$teachingSupervisionTeamMember->is_active) {
            return back()->with('error', 'สมาชิกคนนี้ถูกถอดออกจากชุดแล้ว');
        }

        if ($teachingSupervisionTeamMember->evaluations()->exists()) {
            return back()->with(
                'error',
                'ไม่สามารถเปลี่ยนบุคคลหรือตำแหน่งได้ เนื่องจากมีข้อมูลการประเมินอ้างอิงอยู่'
            );
        }

        $validated = $this->validateMember(
            $request,
            $teachingSupervisionTeamMember->team,
            $teachingSupervisionTeamMember
        );
        $this->eligibleUserOrFail((int) $validated['user_id']);

        $duplicateMemberExists = $teachingSupervisionTeamMember->team
            ->members()
            ->where('user_id', $validated['user_id'])
            ->where('id', '!=', $teachingSupervisionTeamMember->id)
            ->exists();

        if ($duplicateMemberExists) {
            return back()->withErrors([
                'user_id' => 'บุคลากรคนนี้มีประวัติอยู่ในชุดคณะกรรมการนี้แล้ว',
            ]);
        }

        if ($response = $this->ensureExclusiveRoleAvailable(
            $teachingSupervisionTeamMember->team,
            $validated['member_role'],
            $teachingSupervisionTeamMember
        )) {
            return $response;
        }

        $teachingSupervisionTeamMember->update([
            'user_id' => $validated['user_id'],
            'member_role' => $validated['member_role'],
        ]);

        $this->normalizeMemberOrder($teachingSupervisionTeamMember->team_id);

        return back()->with('success', 'แก้ไขสมาชิกคณะกรรมการเรียบร้อยแล้ว');
    }

    public function removeMember(
        Request $request,
        TeachingSupervisionTeamMember $teachingSupervisionTeamMember
    ) {
        $teachingSupervisionTeamMember->load('team.cycle');

        if ($response = $this->ensureCycleManageable(
            $teachingSupervisionTeamMember->team->cycle
        )) {
            return $response;
        }

        if (!$teachingSupervisionTeamMember->is_active) {
            return back()->with('error', 'สมาชิกคนนี้ถูกถอดออกจากชุดแล้ว');
        }

        if ($teachingSupervisionTeamMember->evaluations()->exists()) {
            return back()->with(
                'error',
                'ไม่สามารถถอดสมาชิกคนนี้ได้ เนื่องจากมีข้อมูลการประเมินอ้างอิงอยู่'
            );
        }

        $validated = $request->validate([
            'removal_reason' => ['required', 'string', 'max:1000'],
        ], [
            'removal_reason.required' => 'กรุณาระบุเหตุผลที่ถอดสมาชิกออกจากชุด',
            'removal_reason.max' => 'เหตุผลต้องไม่เกิน 1,000 ตัวอักษร',
        ]);

        $teachingSupervisionTeamMember->update([
            'is_active' => false,
            'removed_at' => now(),
            'removed_by' => $request->user()->id,
            'removal_reason' => $validated['removal_reason'],
        ]);

        $this->normalizeMemberOrder($teachingSupervisionTeamMember->team_id);

        return back()->with('success', 'ถอดสมาชิกออกจากชุดคณะกรรมการเรียบร้อยแล้ว');
    }

    private function validateTeam(
        Request $request,
        TeachingSupervisionCycle $cycle,
        ?TeachingSupervisionTeam $team = null
    ): array {
        return $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('teaching_supervision_teams', 'name')
                    ->where(fn($query) => $query->where('cycle_id', $cycle->id))
                    ->ignore($team?->id),
            ],
            'description' => ['nullable', 'string', 'max:3000'],
            'is_active' => ['boolean'],
        ], [
            'name.required' => 'กรุณากรอกชื่อชุดคณะกรรมการ',
            'name.unique' => 'ชื่อชุดคณะกรรมการนี้มีอยู่ในรอบนิเทศแล้ว',
            'description.max' => 'รายละเอียดต้องไม่เกิน 3,000 ตัวอักษร',
        ]);
    }

    private function validateMember(
        Request $request,
        TeachingSupervisionTeam $team,
        ?TeachingSupervisionTeamMember $member = null
    ): array {
        return $request->validate([
            'user_id' => [
                'required',
                'integer',
                'exists:users,id',
            ],
            'member_role' => [
                'required',
                'string',
                Rule::in(array_keys($this->memberRoles())),
            ],
        ], [
            'user_id.required' => 'กรุณาเลือกบุคลากร',
            'user_id.exists' => 'ไม่พบบุคลากรที่เลือก',
            'member_role.required' => 'กรุณาเลือกตำแหน่งในชุดคณะกรรมการ',
            'member_role.in' => 'ตำแหน่งในชุดคณะกรรมการไม่ถูกต้อง',
        ]);
    }

    private function ensureCycleManageable(TeachingSupervisionCycle $cycle)
    {
        if (in_array($cycle->status, ['completed', 'closed'], true)) {
            return back()->with(
                'error',
                'ไม่สามารถแก้ไขชุดคณะกรรมการของรอบที่เสร็จสิ้นหรือปิดรอบแล้ว'
            );
        }

        return null;
    }

    private function ensureExclusiveRoleAvailable(
        TeachingSupervisionTeam $team,
        string $memberRole,
        ?TeachingSupervisionTeamMember $except = null
    ) {
        if (!in_array($memberRole, ['chair', 'secretary'], true)) {
            return null;
        }

        $exists = $team->members()
            ->where('is_active', true)
            ->where('member_role', $memberRole)
            ->when($except, fn($query) => $query->where('id', '!=', $except->id))
            ->exists();

        if (!$exists) {
            return null;
        }

        $roleLabel = $this->memberRoles()[$memberRole]['label'] ?? $memberRole;

        return back()->withErrors([
            'member_role' => "ชุดคณะกรรมการหนึ่งชุดกำหนด {$roleLabel} ได้เพียง 1 คน",
        ]);
    }

    private function eligibleUserOrFail(int $userId): User
    {
        $user = User::query()
            ->whereKey($userId)
            ->where(function ($query) {
                $query
                    ->whereHas('executive', fn($executiveQuery) => $executiveQuery
                        ->where('is_active', true))
                    ->orWhereHas('teacher', fn($teacherQuery) => $teacherQuery
                        ->where('is_active', true));
            })
            ->first();

        if (!$user) {
            throw ValidationException::withMessages([
                'user_id' => 'บุคลากรที่เลือกต้องเป็นผู้บริหารหรือครูที่ยังเปิดใช้งานอยู่',
            ]);
        }

        return $user;
    }

    private function eligibleUserOptions()
    {
        return User::query()
            ->with([
                'roles',
                'teacher.department',
                'executive.position',
                'executive.division',
            ])
            ->where(function ($query) {
                $query
                    ->whereHas('executive', fn($executiveQuery) => $executiveQuery
                        ->where('is_active', true))
                    ->orWhereHas('teacher', fn($teacherQuery) => $teacherQuery
                        ->where('is_active', true));
            })
            ->get()
            ->map(fn(User $user) => $this->personnelOption($user))
            ->filter()
            ->sortBy('sort_key', SORT_NATURAL | SORT_FLAG_CASE)
            ->map(function (array $item) {
                unset($item['sort_key']);

                return $item;
            })
            ->values();
    }

    private function personnelOption(User $user): array
    {
        /*
        |--------------------------------------------------------------------------
        | ผู้บริหาร
        |--------------------------------------------------------------------------
        */
        if ($user->executive) {
            $executive = $user->executive;
            $position = $executive->position;
            $division = $executive->division;

            $positionName = trim($position?->name_th ?: 'ผู้บริหาร');
            $divisionName = trim($division?->name_th ?: '');
            $positionLevel = $position?->level;

            /*
             * ผู้อำนวยการไม่ต้องต่อชื่อฝ่าย
             *
             * ตัวอย่าง:
             * ผู้อำนวยการ
             * รองผู้อำนวยการฝ่ายวิชาการ
             */
            if (
                $positionLevel === 'director'
                || $divisionName === ''
            ) {
                $positionLabel = $positionName;
            } elseif (str_contains($positionName, $divisionName)) {
                $positionLabel = $positionName;
            } else {
                $positionLabel = $positionName . $divisionName;
            }

            $positionSort = match ($positionLevel) {
                'director' => 10,
                'deputy_director' => 20,
                'assistant_director' => 30,
                'head' => 40,
                default => 90 + (int) ($position?->sort_order ?? 0),
            };

            $positionKey = $position?->id
                ? 'executive-position-' . $position->id
                : 'executive-position-' . md5($positionName);

            $searchText = implode(' ', array_filter([
                $user->name,
                $positionName,
                $positionLabel,
                $divisionName,
                'ผู้บริหาร',
            ]));

            return [
                'id' => $user->id,
                'name' => $user->name,

                'person_type' => 'executive',
                'person_type_label' => 'ผู้บริหาร',

                'group_key' => 'executives',
                'group_label' => 'ผู้บริหาร',
                'group_sort' => 0,

                'department_id' => null,
                'department_label' => null,

                'division_id' => $division?->id,
                'division_label' => $divisionName ?: null,

                'position_key' => $positionKey,
                'position_value' => $positionName,
                'position_label' => $positionLabel,
                'position_short_label' => $positionName,
                'position_sort' => $positionSort,

                'search_text' => $searchText,
                'sort_key' => sprintf(
                    '%05d|%05d|%s',
                    0,
                    $positionSort,
                    $user->name
                ),

                'label' => implode(' · ', array_filter([
                    $user->name,
                    $positionLabel,
                ])),
            ];
        }

        /*
        |--------------------------------------------------------------------------
        | ครู
        |--------------------------------------------------------------------------
        */
        if ($user->teacher) {
            $teacher = $user->teacher;
            $department = $teacher->department;

            $positionValue = preg_replace(
                '/\s+/u',
                ' ',
                trim((string) ($teacher->position ?: 'ครู'))
            );

            $positionMeta = $this->teacherPositionMeta($positionValue);

            $departmentLabel = trim(
                $department?->name_th ?: 'ไม่ระบุแผนก'
            );

            $groupSort = $department
                ? 1000 + (int) $department->id
                : 9999;

            $searchText = implode(' ', array_filter([
                $user->name,
                $positionValue,
                $positionMeta['label'],
                $departmentLabel,
                'ครู',
            ]));

            return [
                'id' => $user->id,
                'name' => $user->name,

                'person_type' => 'teacher',
                'person_type_label' => 'ครู',

                'group_key' => $department
                    ? 'department-' . $department->id
                    : 'department-none',

                'group_label' => $departmentLabel,
                'group_sort' => $groupSort,

                'department_id' => $department?->id,
                'department_label' => $departmentLabel,

                'division_id' => null,
                'division_label' => null,

                /*
                 * position_label ใช้แสดงตำแหน่งจริงแบบเต็ม
                 * position_short_label ใช้แสดงชื่อย่อในจุดที่ต้องการความกระชับ
                 */
                'position_key' => 'teacher-position-' . $positionMeta['key'],
                'position_value' => $positionValue,
                'position_label' => $positionValue,
                'position_short_label' => $positionMeta['label'],
                'position_sort' => $positionMeta['sort'],

                'search_text' => $searchText,
                'sort_key' => sprintf(
                    '%05d|%05d|%s',
                    $groupSort,
                    $positionMeta['sort'],
                    $user->name
                ),

                'label' => implode(' · ', array_filter([
                    $user->name,
                    $positionMeta['label'],
                    $departmentLabel,
                ])),
            ];
        }

        /*
        |--------------------------------------------------------------------------
        | กรณีไม่พบข้อมูลผู้บริหารหรือครู
        |--------------------------------------------------------------------------
        */
        return [
            'id' => $user->id,
            'name' => $user->name,

            'person_type' => 'other',
            'person_type_label' => 'บุคลากร',

            'group_key' => 'other',
            'group_label' => 'บุคลากรอื่น',
            'group_sort' => 99999,

            'department_id' => null,
            'department_label' => null,

            'division_id' => null,
            'division_label' => null,

            'position_key' => 'other',
            'position_value' => 'บุคลากร',
            'position_label' => 'บุคลากร',
            'position_short_label' => 'บุคลากร',
            'position_sort' => 999,

            'search_text' => trim($user->name . ' บุคลากร'),
            'sort_key' => sprintf(
                '%05d|%05d|%s',
                99999,
                999,
                $user->name
            ),

            'label' => implode(' · ', array_filter([
                $user->name,
                'บุคลากร',
            ])),
        ];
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

    private function selectedCyclePayload(TeachingSupervisionCycle $cycle): array
    {
        return [
            'id' => $cycle->id,
            'name' => $cycle->name,
            'status' => $cycle->status,
            'status_label' => $cycle->status_label,
            'academic_term_label' => $this->academicTermLabel($cycle),
            'can_manage' => !in_array($cycle->status, ['completed', 'closed'], true),
            'can_delete_teams' => $cycle->status === 'draft',
            'teams' => $cycle->teams
                ->map(function (TeachingSupervisionTeam $team) {
                    $activeMembers = $team->members->where('is_active', true);

                    return [
                        'id' => $team->id,
                        'cycle_id' => $team->cycle_id,
                        'name' => $team->name,
                        'description' => $team->description,
                        'sort_order' => (int) $team->sort_order,
                        'is_active' => (bool) $team->is_active,
                        'assignments_count' => (int) ($team->assignments_count ?? 0),
                        'members_count' => $activeMembers->count(),
                        'evaluators_count' => $activeMembers
                            ->whereIn('member_role', ['chair', 'member'])
                            ->count(),
                        'has_chair' => $activeMembers
                            ->where('member_role', 'chair')
                            ->isNotEmpty(),
                        'has_secretary' => $activeMembers
                            ->where('member_role', 'secretary')
                            ->isNotEmpty(),
                        'members' => $team->members
                            ->map(function (TeachingSupervisionTeamMember $member) {
                                $personnel = $member->user
                                    ? $this->personnelOption($member->user)
                                    : [
                                        'id' => null,
                                        'name' => '-',
                                        'person_type' => 'other',
                                        'person_type_label' => 'บุคลากร',
                                        'group_key' => 'other',
                                        'group_label' => 'บุคลากรอื่น',
                                        'group_sort' => 99999,
                                        'position_key' => 'other',
                                        'position_value' => 'ไม่ระบุตำแหน่ง',
                                        'position_label' => 'ไม่ระบุตำแหน่ง',
                                        'position_short_label' => 'ไม่ระบุตำแหน่ง',
                                        'position_sort' => 999,
                                    ];

                                return [
                                    'id' => $member->id,
                                    'team_id' => $member->team_id,
                                    'user_id' => $member->user_id,
                                    'member_role' => $member->member_role,
                                    'member_role_label' => $member->member_role_label,
                                    'can_evaluate' => $member->can_evaluate,
                                    'is_active' => (bool) $member->is_active,
                                    'appointed_at' => optional($member->appointed_at)->toIso8601String(),
                                    'removed_at' => optional($member->removed_at)->toIso8601String(),
                                    'removal_reason' => $member->removal_reason,
                                    'user' => $personnel,
                                ];
                            })
                            ->values(),
                    ];
                })
                ->values(),
        ];
    }

    private function memberRoleOptions()
    {
        return collect($this->memberRoles())
            ->map(fn(array $data, string $value) => [
                'value' => $value,
                'label' => $data['label'] ?? $value,
                'can_evaluate' => (bool) ($data['can_evaluate'] ?? false),
                'can_track_team' => (bool) ($data['can_track_team'] ?? false),
                'can_approve_result' => (bool) ($data['can_approve_result'] ?? false),
            ])
            ->values();
    }

    private function memberRoles(): array
    {
        return config('smartcare.teaching_supervision.team_member_roles', []);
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

    private function normalizeTeamOrder(int $cycleId): void
    {
        TeachingSupervisionTeam::query()
            ->where('cycle_id', $cycleId)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->each(function (TeachingSupervisionTeam $team, int $index) {
                $expectedOrder = ($index + 1) * 10;

                if ((int) $team->sort_order !== $expectedOrder) {
                    $team->update(['sort_order' => $expectedOrder]);
                }
            });
    }

    private function normalizeMemberOrder(int $teamId): void
    {
        $roleOrder = [
            'chair' => 10,
            'member' => 20,
            'secretary' => 30,
        ];

        $members = TeachingSupervisionTeamMember::query()
            ->with([
                'user.teacher.department',
                'user.executive.position',
                'user.executive.division',
            ])
            ->where('team_id', $teamId)
            ->where('is_active', true)
            ->get()
            ->sort(function (
                TeachingSupervisionTeamMember $left,
                TeachingSupervisionTeamMember $right
            ) use ($roleOrder) {
                $leftRoleOrder = $roleOrder[$left->member_role] ?? 999;
                $rightRoleOrder = $roleOrder[$right->member_role] ?? 999;

                if ($leftRoleOrder !== $rightRoleOrder) {
                    return $leftRoleOrder <=> $rightRoleOrder;
                }

                $leftOption = $left->user
                    ? $this->personnelOption($left->user)
                    : null;
                $rightOption = $right->user
                    ? $this->personnelOption($right->user)
                    : null;

                $leftPositionOrder = (int) ($leftOption['position_sort'] ?? 9999);
                $rightPositionOrder = (int) ($rightOption['position_sort'] ?? 9999);

                if ($leftPositionOrder !== $rightPositionOrder) {
                    return $leftPositionOrder <=> $rightPositionOrder;
                }

                $leftName = (string) ($leftOption['name'] ?? $left->user?->name ?? '');
                $rightName = (string) ($rightOption['name'] ?? $right->user?->name ?? '');

                return strnatcasecmp($leftName, $rightName);
            })
            ->values();

        foreach ($members as $index => $member) {
            $expectedOrder = ($index + 1) * 10;

            if ((int) $member->sort_order !== $expectedOrder) {
                $member->update(['sort_order' => $expectedOrder]);
            }
        }
    }

    private function personnelPositionLabel(User $user): string
    {
        if ($user->executive) {
            $position = trim(
                $user->executive->position?->name_th ?: 'ผู้บริหาร'
            );

            $division = trim(
                $user->executive->division?->name_th ?: ''
            );

            if (
                !$division ||
                $user->executive->position?->level === 'director'
            ) {
                return $position;
            }

            if (str_contains($position, $division)) {
                return $position;
            }

            return trim($position . $division);
        }

        if ($user->teacher) {
            return trim($user->teacher->position ?: 'ครู');
        }

        return $user->role_name_th ?: 'บุคลากร';
    }
}
