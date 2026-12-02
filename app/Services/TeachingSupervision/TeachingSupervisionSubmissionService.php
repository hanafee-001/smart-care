<?php

namespace App\Services\TeachingSupervision;

use App\Models\ClassSchedule;
use App\Models\TeachingSupervisionAssignment;
use App\Models\TeachingSupervisionSubmission;
use App\Models\TeachingSupervisionTeamMember;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TeachingSupervisionSubmissionService
{
    public function pagePayload(User $user, ?int $assignmentId = null): array
    {
        $teacher = $user->teacher;

        if (! $teacher) {
            throw new AuthorizationException('ไม่พบข้อมูลครูที่ผูกกับบัญชีผู้ใช้นี้');
        }

        $assignments = TeachingSupervisionAssignment::query()
            ->with([
                'teacher',
                'cycle.academicTerm.academicYear',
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
            ])
            ->where('teacher_id', $teacher->id)
            ->where('status', 'assigned')
            ->orderByDesc('id')
            ->get();

        $selected = $this->resolveSelectedAssignment($assignments, $assignmentId);

        return [
            'assignments' => $assignments
                ->map(fn (TeachingSupervisionAssignment $assignment) => $this->assignmentSummary($assignment))
                ->values(),
            'selected_assignment' => $selected
                ? $this->assignmentDetail($selected)
                : null,
            'upload_limits' => [
                'lesson_plan_max_mb' => (int) config(
                    'smartcare.teaching_supervision.lesson_plan.max_size_mb',
                    10
                ),
                'video_max_mb' => (int) config(
                    'smartcare.teaching_supervision.video.max_size_mb',
                    500
                ),
                'video_max_duration_seconds' => (int) config(
                    'smartcare.teaching_supervision.video.max_duration_seconds',
                    900
                ),
            ],
        ];
    }

    public function saveDraft(
        User $user,
        TeachingSupervisionAssignment $assignment,
        array $data
    ): TeachingSupervisionSubmission {
        $assignment->loadMissing(['cycle', 'teacher', 'submission']);

        $this->assertOwner($user, $assignment);
        $this->assertEditable($assignment, $assignment->submission);
        $this->assertClassScheduleBelongsToAssignment(
            $assignment,
            $data['class_schedule_id'] ?? null
        );

        return DB::transaction(function () use ($assignment, $data) {
            $submission = TeachingSupervisionSubmission::query()
                ->lockForUpdate()
                ->firstOrNew(['assignment_id' => $assignment->id]);

            $submission->fill([
                'class_schedule_id' => $data['class_schedule_id'] ?? null,
                'lesson_unit_no' => $this->nullableTrim($data['lesson_unit_no'] ?? null),
                'lesson_unit_title' => $this->nullableTrim($data['lesson_unit_title'] ?? null),
                'learning_outcomes' => $this->nullableTrim($data['learning_outcomes'] ?? null),
                'teaching_methods' => $this->nullableTrim($data['teaching_methods'] ?? null),
                'teaching_tools' => $this->nullableTrim($data['teaching_tools'] ?? null),
                'additional_note' => $this->nullableTrim($data['additional_note'] ?? null),
                'video_source_type' => $data['video_source_type'] ?? 'upload',
                'video_url' => ($data['video_source_type'] ?? 'upload') === 'external_link'
                    ? $this->nullableTrim($data['video_url'] ?? null)
                    : null,
                'video_provider' => ($data['video_source_type'] ?? 'upload') === 'external_link'
                    ? $this->detectVideoProvider($data['video_url'] ?? null)
                    : null,
                'video_access_confirmed' => ($data['video_source_type'] ?? 'upload') === 'external_link'
                    ? (bool) ($data['video_access_confirmed'] ?? false)
                    : false,
                'video_duration_confirmed' => ($data['video_source_type'] ?? 'upload') === 'external_link'
                    ? (bool) ($data['video_duration_confirmed'] ?? false)
                    : false,
            ]);

            if (! $submission->exists) {
                $submission->status = 'draft';
            }

            $submission->save();

            return $submission->fresh();
        });
    }

    public function submit(
        User $user,
        TeachingSupervisionAssignment $assignment,
        array $options = []
    ): TeachingSupervisionSubmission {
        $assignment->loadMissing(['cycle', 'teacher', 'submission']);

        $this->assertOwner($user, $assignment);
        $this->assertEditable($assignment, $assignment->submission);

        return DB::transaction(function () use ($assignment, $options) {
            $submission = TeachingSupervisionSubmission::query()
                ->where('assignment_id', $assignment->id)
                ->lockForUpdate()
                ->first();

            if (! $submission) {
                throw ValidationException::withMessages([
                    'submission' => 'กรุณาบันทึกร่างและกรอกข้อมูลให้ครบก่อนส่ง',
                ]);
            }

            $this->assertComplete($assignment, $submission, $options);

            /*
            |--------------------------------------------------------------------------
            | Submit / Resubmit
            |--------------------------------------------------------------------------
            |
            | ข้อมูลเทคนิคและเครื่องมือเป็นของครูรายคนใน Submission นี้
            | หากรายการเคยถูกส่งกลับ เมื่อครูส่งใหม่ให้ล้างประวัติการส่งกลับ
            | ที่ใช้ควบคุมสถานะปัจจุบัน เพื่อไม่ให้เหตุผลเก่าค้างบนหน้าครู
            |
            */
            $submission->forceFill([
                'status' => 'submitted',
                'submitted_at' => now(),
                'video_access_confirmed' => array_key_exists('video_access_confirmed', $options)
                    ? (bool) $options['video_access_confirmed']
                    : (bool) $submission->video_access_confirmed,
                'video_duration_confirmed' => array_key_exists('video_duration_confirmed', $options)
                    ? (bool) $options['video_duration_confirmed']
                    : (bool) $submission->video_duration_confirmed,
                'returned_at' => null,
                'returned_by' => null,
                'returned_reason' => null,
            ])->save();

            return $submission->fresh();
        });
    }

    public function assignmentPayload(
        User $user,
        TeachingSupervisionAssignment $assignment
    ): array {
        $assignment->load([
            'teacher',
            'cycle.academicTerm.academicYear',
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
        ]);

        $this->assertOwner($user, $assignment);

        return $this->assignmentDetail($assignment);
    }

    private function resolveSelectedAssignment(
        Collection $assignments,
        ?int $assignmentId
    ): ?TeachingSupervisionAssignment {
        if ($assignmentId) {
            $selected = $assignments->firstWhere('id', $assignmentId);

            if ($selected) {
                return $selected;
            }
        }

        return $assignments->first(function (TeachingSupervisionAssignment $assignment) {
            return $assignment->submission?->status === 'returned';
        })
            ?? $assignments->first(function (TeachingSupervisionAssignment $assignment) {
                return $assignment->cycle?->status === 'submission_open';
            })
            ?? $assignments->first();
    }

    private function assignmentSummary(TeachingSupervisionAssignment $assignment): array
    {
        $state = $this->writeState($assignment, $assignment->submission);

        return [
            'id' => $assignment->id,
            'cycle_id' => $assignment->cycle_id,
            'cycle_name' => $assignment->cycle?->name,
            'cycle_status' => $assignment->cycle?->status,
            'cycle_status_label' => $assignment->cycle?->status_label,
            'term_label' => $this->termLabel($assignment),
            'team_name' => $assignment->team?->name,
            'submission_status' => $assignment->submission?->status ?: 'not_started',
            'submission_status_label' => $assignment->submission?->status_label ?: 'ยังไม่เริ่ม',
            'can_edit' => $state['can_edit'],
            'due_date' => optional($assignment->cycle?->submission_end_date)->toDateString(),
        ];
    }

    private function assignmentDetail(TeachingSupervisionAssignment $assignment): array
    {
        $submission = $assignment->submission;
        $state = $this->writeState($assignment, $submission);

        return [
            'id' => $assignment->id,
            'status' => $assignment->status,
            'status_label' => $assignment->status_label,
            'cycle' => [
                'id' => $assignment->cycle?->id,
                'name' => $assignment->cycle?->name,
                'status' => $assignment->cycle?->status,
                'status_label' => $assignment->cycle?->status_label,
                'submission_start_date' => optional(
                    $assignment->cycle?->submission_start_date
                )->toDateString(),
                'submission_end_date' => optional(
                    $assignment->cycle?->submission_end_date
                )->toDateString(),
                'evaluation_start_date' => optional(
                    $assignment->cycle?->evaluation_start_date
                )->toDateString(),
                'evaluation_end_date' => optional(
                    $assignment->cycle?->evaluation_end_date
                )->toDateString(),
                'term_label' => $this->termLabel($assignment),
                'description' => $assignment->cycle?->description,
            ],
            'team' => [
                'id' => $assignment->team?->id,
                'name' => $assignment->team?->name,
                'description' => $assignment->team?->description,
                'members' => $assignment->team?->members
                    ?->map(fn (TeachingSupervisionTeamMember $member) => $this->teamMemberPayload($member))
                    ->values()
                    ->all() ?? [],
            ],
            'schedule_options' => $this->scheduleOptions($assignment),
            'submission' => $this->submissionPayload($submission),
            'write_state' => $state,
        ];
    }

    private function scheduleOptions(TeachingSupervisionAssignment $assignment): array
    {
        $termId = $assignment->cycle?->academic_term_id;

        if (! $termId) {
            return [];
        }

        return ClassSchedule::query()
            ->with([
                'subject',
                'studentGroups.department',
                'studentGroups.program',
                'studentGroups.educationLevel',
            ])
            ->where('teacher_id', $assignment->teacher_id)
            ->where('academic_term_id', $termId)
            ->where('status', 'active')
            ->where('is_active', true)
            ->whereHas('studentGroups')
            ->get()
            ->sortBy(function (ClassSchedule $schedule) {
                return sprintf(
                    '%s|%02d|%02d|%02d',
                    $schedule->subject?->subject_code ?? '',
                    (int) ($schedule->day_of_week ?? 0),
                    (int) ($schedule->period_start ?? 0),
                    (int) ($schedule->period_end ?? 0)
                );
            })
            ->values()
            ->map(function (ClassSchedule $schedule) {
                $subject = $schedule->subject;
                $groups = $schedule->studentGroups
                    ->sortBy(fn ($group) => $group->short_name_th ?: $group->group_code)
                    ->values();

                $groupName = $this->groupDisplayLabel($groups);
                $roomLabel = filled($schedule->room)
                    ? " · ห้อง {$schedule->room}"
                    : '';

                return [
                    'id' => $schedule->id,
                    'class_schedule_id' => $schedule->id,
                    'student_group_ids' => $groups->pluck('id')->values()->all(),
                    'subject_code' => $subject?->subject_code,
                    'subject_name' => $subject?->name_th,
                    'group_name' => $groupName,
                    'group_names' => $groups
                        ->map(fn ($group) => $this->singleGroupLabel($group))
                        ->filter()
                        ->values()
                        ->all(),
                    'day_label' => $schedule->day_label,
                    'period_label' => $schedule->period_label,
                    'time_label' => $schedule->period_time_label,
                    'room' => $schedule->room,
                    'label' => trim(sprintf(
                        '%s %s · %s · %s %s%s',
                        $subject?->subject_code ?? '',
                        $subject?->name_th ?? 'ไม่ระบุรายวิชา',
                        $groupName,
                        $schedule->day_label ?? '',
                        $schedule->period_label ?? '',
                        $roomLabel
                    )),
                ];
            })
            ->all();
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

        if ($canCompact) {
            $prefix = $parsed->first()['prefix'];
            $suffix = $parsed->first()['suffix'];
            $numbers = $parsed
                ->pluck('number')
                ->unique()
                ->sort()
                ->values()
                ->all();

            return $prefix.$this->compactNumberRanges($numbers).$suffix;
        }

        return $labels->implode(', ');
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

    private function submissionPayload(?TeachingSupervisionSubmission $submission): array
    {
        if (! $submission) {
            return [
                'id' => null,
                'status' => 'not_started',
                'status_label' => 'ยังไม่เริ่ม',
                'class_schedule_id' => null,
                'lesson_unit_no' => '',
                'lesson_unit_title' => '',
                'learning_outcomes' => '',
                'teaching_methods' => '',
                'teaching_tools' => '',
                'additional_note' => '',
                'submitted_at' => null,
                'returned_at' => null,
                'returned_reason' => null,
                'lesson_plan' => null,
                'video' => null,
                'video_source_type' => 'upload',
                'video_url' => '',
                'video_provider' => null,
                'video_access_confirmed' => false,
                'video_duration_confirmed' => false,
                'selected_schedule' => null,
            ];
        }

        $schedule = $submission->classSchedule
            ?: $submission->scheduleGroup?->classSchedule;

        $schedule?->loadMissing([
            'subject',
            'studentGroups.department',
            'studentGroups.program',
            'studentGroups.educationLevel',
        ]);

        $subject = $schedule?->subject;
        $groups = $schedule?->studentGroups?->values() ?? collect();

        return [
            'id' => $submission->id,
            'status' => $submission->status,
            'status_label' => $submission->status_label,
            'class_schedule_id' => $submission->class_schedule_id
                ?: $schedule?->id,
            'lesson_unit_no' => $submission->lesson_unit_no ?: '',
            'lesson_unit_title' => $submission->lesson_unit_title ?: '',
            'learning_outcomes' => $submission->learning_outcomes ?: '',
            'teaching_methods' => $submission->teaching_methods ?: '',
            'teaching_tools' => $submission->teaching_tools ?: '',
            'additional_note' => $submission->additional_note ?: '',
            'submitted_at' => optional($submission->submitted_at)->toIso8601String(),
            'returned_at' => optional($submission->returned_at)->toIso8601String(),
            'returned_reason' => $submission->returned_reason,
            'lesson_plan' => $submission->lesson_plan_path ? [
                'name' => $submission->lesson_plan_original_name,
                'mime_type' => $submission->lesson_plan_mime_type,
                'size' => $submission->lesson_plan_size,
                'uploaded_at' => optional($submission->lesson_plan_uploaded_at)->toIso8601String(),
                'url' => route(
                    'spa.teaching-supervision.files.lesson-plan',
                    ['submission' => $submission->id],
                    false
                ),
            ] : null,
            'video_source_type' => $submission->video_source_type ?: 'upload',
            'video_url' => $submission->video_url ?: '',
            'video_provider' => $submission->video_provider,
            'video_access_confirmed' => (bool) $submission->video_access_confirmed,
            'video_duration_confirmed' => (bool) $submission->video_duration_confirmed,
            'video' => $this->videoPayload($submission),
            'selected_schedule' => $schedule ? [
                'subject_code' => $subject?->subject_code,
                'subject_name' => $subject?->name_th,
                'group_name' => $this->groupDisplayLabel($groups),
                'group_names' => $groups
                    ->map(fn ($group) => $this->singleGroupLabel($group))
                    ->filter()
                    ->values()
                    ->all(),
                'day_label' => $schedule?->day_label,
                'period_label' => $schedule?->period_label,
                'time_label' => $schedule?->period_time_label,
                'room' => $schedule?->room,
            ] : null,
        ];
    }

    private function teamMemberPayload(TeachingSupervisionTeamMember $member): array
    {
        $user = $member->user;
        $teacher = $user?->teacher;
        $executive = $user?->executive;

        $name = $executive?->full_name
            ?: $teacher?->full_name
            ?: $user?->name
            ?: 'ไม่ระบุชื่อ';

        $position = null;

        if ($executive) {
            $positionName = $executive->position?->name_th;
            $divisionName = $executive->division?->name_th;
            $position = trim(collect([$positionName, $divisionName])->filter()->implode(' '));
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
            'can_evaluate' => $member->can_evaluate,
        ];
    }

    private function writeState(
        TeachingSupervisionAssignment $assignment,
        ?TeachingSupervisionSubmission $submission
    ): array {
        $cycle = $assignment->cycle;
        $status = $submission?->status;

        if ($assignment->status !== 'assigned') {
            return $this->lockedState('งานนิเทศนี้ถูกยกเลิกหรือไม่ได้อยู่ในสถานะที่ใช้งานได้');
        }

        if (in_array($cycle?->status, ['completed', 'closed'], true)) {
            return $this->lockedState('รอบนิเทศนี้เสร็จสิ้นหรือปิดรอบแล้ว');
        }

        if ($status === 'returned') {
            return [
                'can_edit' => true,
                'can_submit' => true,
                'reason_code' => 'returned',
                'message' => 'ข้อมูลถูกส่งกลับให้แก้ไข กรุณาปรับข้อมูลตามเหตุผลที่แจ้งแล้วส่งใหม่',
            ];
        }

        if ($status && ! in_array($status, ['draft'], true)) {
            return $this->lockedState('ข้อมูลถูกส่งแล้ว จึงไม่สามารถแก้ไขได้');
        }

        if ($cycle?->status !== 'submission_open') {
            return $this->lockedState('รอบนิเทศยังไม่เปิดรับข้อมูลจากครู');
        }

        $today = Carbon::now(config('app.timezone', 'Asia/Bangkok'))->startOfDay();
        $start = $cycle?->submission_start_date?->copy()->startOfDay();
        $end = $cycle?->submission_end_date?->copy()->endOfDay();

        if ($start && $today->lt($start)) {
            return $this->lockedState('ยังไม่ถึงช่วงเวลาส่งข้อมูลรับการนิเทศ');
        }

        if ($end && $today->gt($end)) {
            return $this->lockedState('พ้นกำหนดส่งข้อมูลรับการนิเทศแล้ว');
        }

        return [
            'can_edit' => true,
            'can_submit' => true,
            'reason_code' => null,
            'message' => null,
        ];
    }

    private function lockedState(string $message): array
    {
        return [
            'can_edit' => false,
            'can_submit' => false,
            'reason_code' => 'locked',
            'message' => $message,
        ];
    }

    private function assertOwner(User $user, TeachingSupervisionAssignment $assignment): void
    {
        if ((int) $assignment->teacher?->user_id !== (int) $user->id) {
            throw new AuthorizationException('คุณไม่มีสิทธิ์จัดการข้อมูลรับการนิเทศนี้');
        }
    }

    private function assertEditable(
        TeachingSupervisionAssignment $assignment,
        ?TeachingSupervisionSubmission $submission
    ): void {
        $state = $this->writeState($assignment, $submission);

        if (! $state['can_edit']) {
            throw ValidationException::withMessages([
                'submission' => $state['message'] ?: 'ไม่สามารถแก้ไขข้อมูลได้',
            ]);
        }
    }

    private function assertClassScheduleBelongsToAssignment(
        TeachingSupervisionAssignment $assignment,
        ?int $classScheduleId
    ): void {
        if (! $classScheduleId) {
            return;
        }

        $exists = ClassSchedule::query()
            ->whereKey($classScheduleId)
            ->where('teacher_id', $assignment->teacher_id)
            ->where('academic_term_id', $assignment->cycle?->academic_term_id)
            ->where('status', 'active')
            ->where('is_active', true)
            ->whereHas('studentGroups')
            ->exists();

        if (! $exists) {
            throw ValidationException::withMessages([
                'class_schedule_id' => 'ตารางสอนที่เลือกไม่อยู่ในตารางสอนของคุณสำหรับภาคเรียนนี้',
            ]);
        }
    }

    private function assertComplete(
        TeachingSupervisionAssignment $assignment,
        TeachingSupervisionSubmission $submission,
        array $options = []
    ): void {
        $this->assertClassScheduleBelongsToAssignment(
            $assignment,
            $submission->class_schedule_id
        );

        $errors = [];

        if (! $submission->class_schedule_id) {
            $errors['class_schedule_id'] = ['กรุณาเลือกรายวิชาและกลุ่มผู้เรียน'];
        }

        if (! filled($submission->lesson_unit_no)) {
            $errors['lesson_unit_no'] = ['กรุณาระบุหน่วยการเรียนรู้ที่'];
        }

        if (! filled($submission->lesson_unit_title)) {
            $errors['lesson_unit_title'] = ['กรุณาระบุชื่อหน่วยการเรียนรู้'];
        }

        if (! filled($submission->learning_outcomes)) {
            $errors['learning_outcomes'] = ['กรุณาระบุผลลัพธ์การเรียนรู้'];
        }

        if (! filled($submission->teaching_methods)) {
            $errors['teaching_methods'] = ['กรุณาระบุเทคนิคหรือวิธีการสอนที่ใช้'];
        }

        if (! filled($submission->teaching_tools)) {
            $errors['teaching_tools'] = ['กรุณาระบุสื่อและเครื่องมือที่ใช้'];
        }

        if (! filled($submission->lesson_plan_path)) {
            $errors['lesson_plan'] = ['กรุณาอัปโหลดไฟล์แผนการสอน PDF'];
        }

        if ($submission->video_source_type === 'external_link') {
            if (! filled($submission->video_url)) {
                $errors['video_url'] = ['กรุณาระบุลิงก์คลิปการสอน'];
            }

            $accessConfirmed = array_key_exists('video_access_confirmed', $options)
                ? (bool) $options['video_access_confirmed']
                : (bool) $submission->video_access_confirmed;
            $durationConfirmed = array_key_exists('video_duration_confirmed', $options)
                ? (bool) $options['video_duration_confirmed']
                : (bool) $submission->video_duration_confirmed;

            if (! $accessConfirmed) {
                $errors['video_access_confirmed'] = ['กรุณายืนยันว่าผู้ที่มีลิงก์สามารถเปิดดูคลิปได้'];
            }

            if (! $durationConfirmed) {
                $errors['video_duration_confirmed'] = ['กรุณายืนยันว่าคลิปมีความยาวไม่เกิน 15 นาที'];
            }
        } elseif (! filled($submission->video_path)) {
            $errors['video'] = ['กรุณาอัปโหลดคลิปการสอน'];
        }

        if ($errors) {
            throw ValidationException::withMessages($errors);
        }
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

    private function nullableTrim(?string $value): ?string
    {
        $value = is_string($value) ? trim($value) : null;

        return $value === '' ? null : $value;
    }

    private function detectVideoProvider(?string $url): ?string
    {
        $host = strtolower((string) parse_url((string) $url, PHP_URL_HOST));
        $host = preg_replace('/^www\./', '', $host);

        if ($host === '' || $host === null) {
            return null;
        }

        return match (true) {
            $host === 'youtu.be', str_ends_with($host, 'youtube.com') => 'youtube',
            str_ends_with($host, 'drive.google.com') => 'google_drive',
            str_ends_with($host, 'onedrive.live.com'),
            str_ends_with($host, '1drv.ms'),
            str_ends_with($host, 'sharepoint.com') => 'onedrive',
            default => 'other',
        };
    }

    private function videoPayload(TeachingSupervisionSubmission $submission): ?array
    {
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
            'uploaded_at' => optional($submission->video_uploaded_at)->toIso8601String(),
            'url' => route(
                'spa.teaching-supervision.files.video',
                ['submission' => $submission->id],
                false
            ),
            'is_external' => false,
        ];
    }
}
