<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\ClassSchedule;
use App\Models\EnrollmentStatus;
use App\Models\EnrollmentType;
use App\Models\StudentEnrollment;
use App\Models\StudentGroup;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TeacherEnrollmentController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request)
    {
        $user = $request->user();

        abort_unless(
            $user->can('teacher-enrollments.view'),
            403
        );

        $teacher = $user->teacher;

        abort_unless($teacher, 403);

        $currentTerm = AcademicTerm::query()
            ->with('academicYear')
            ->where('is_current', true)
            ->where('is_active', true)
            ->first();

        $advisorGroups = $teacher->advisingGroups()
            ->with([
                'department',
                'program',
                'educationLevel',
            ])
            ->where('student_groups.is_active', true)
            ->orderBy('student_groups.id')
            ->get();

        return response()->json([
            'current_term' => $currentTerm,
            'advisor_groups' => $advisorGroups,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | My Teaching Offerings (เฉพาะรายวิชาที่ครูผู้ Login สอนจริง)
    |--------------------------------------------------------------------------
    */

    public function teachingOfferings(Request $request)
    {
        abort_unless($request->user()->can('teacher-enrollments.view'), 403);

        $teacher = $request->user()->teacher;
        abort_unless($teacher, 403);

        $term = $this->currentTermOrFail();
        $studyingStatusId = $this->enrollmentStatusId('studying');

        $schedules = ClassSchedule::query()
            ->with([
                'subject',
                'studentGroups.students' => fn ($query) => $query
                    ->where('students.is_active', true),
            ])
            ->where('academic_term_id', $term->id)
            ->where('teacher_id', $teacher->id)
            ->where('is_active', true)
            ->orderBy('subject_id')
            ->orderBy('day_of_week')
            ->orderBy('period_start')
            ->get();

        // Query ครั้งเดียวสำหรับทุกวิชา ไม่ query ซ้ำในแต่ละบัตรรายวิชา
        $enrollments = StudentEnrollment::query()
            ->where('academic_term_id', $term->id)
            ->whereIn('class_schedule_id', $schedules->pluck('id'))
            ->get([
                'student_group_id', 'student_id', 'class_schedule_id',
                'enrollment_status_id', 'dropped_at',
            ]);

        $offerings = $schedules
            ->groupBy('subject_id')
            ->map(function ($subjectSchedules) use ($enrollments, $studyingStatusId) {
                $first = $subjectSchedules->first();
                $groups = $subjectSchedules->flatMap(fn ($schedule) => $schedule->studentGroups)
                    ->unique('id')
                    ->sortBy('id')
                    ->values();

                $groupSummaries = $groups->map(function ($group) use (
                    $subjectSchedules, $enrollments, $studyingStatusId
                ) {
                    // แต่ละกลุ่มอาจมี schedule_ids ไม่เหมือนกัน
                    $ids = $subjectSchedules
                        ->filter(fn ($schedule) => $schedule->studentGroups->contains('id', $group->id))
                        ->pluck('id')
                        ->values();

                    $students = $group->students;
                    $groupEnrollments = $enrollments
                        ->where('student_group_id', $group->id)
                        ->whereIn('class_schedule_id', $ids);

                    // ครบ = นักเรียนมีสถานะ studying ครบทุก schedule ของกลุ่มนั้น
                    $completed = $students->filter(function ($student) use (
                        $groupEnrollments, $ids, $studyingStatusId
                    ) {
                        $registeredIds = $groupEnrollments
                            ->where('student_id', $student->id)
                            ->filter(fn ($enrollment) =>
                                (int) $enrollment->enrollment_status_id === $studyingStatusId
                                && $enrollment->dropped_at === null
                            )
                            ->pluck('class_schedule_id')
                            ->unique();

                        return $ids->diff($registeredIds)->isEmpty();
                    })->count();

                    $total = $students->count();
                    $remaining = max(0, $total - $completed);

                    return [
                        'id' => $group->id,
                        'group_code' => $group->group_code,
                        'name_th' => $group->name_th,
                        'short_name_th' => $group->short_name_th,
                        'total_students' => $total,
                        'enrolled_students' => $completed,
                        'remaining_students' => $remaining,
                    ];
                });

                $total = $groupSummaries->sum('total_students');
                $completed = $groupSummaries->sum('enrolled_students');

                return [
                    'key' => (string) $first->subject_id,
                    'subject_id' => $first->subject_id,
                    'subject_code' => $first->subject?->subject_code,
                    'subject_name' => $first->subject?->name_th,
                    'student_groups' => $groupSummaries->values(),
                    'total_students' => $total,
                    'enrolled_students' => $completed,
                    'remaining_students' => max(0, $total - $completed),
                    'enrollment_progress' => $total > 0
                        ? round(($completed / $total) * 100)
                        : 0,
                    'enrollment_status' => match (true) {
                        $total === 0 => 'no_students',
                        $completed === 0 => 'not_started',
                        $completed < $total => 'in_progress',
                        default => 'completed',
                    },
                ];
            })
            ->sortBy('subject_code')
            ->values();

        return response()->json([
            'current_term' => $term,
            'offerings' => $offerings,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Teaching Offering / Group Detail
    |--------------------------------------------------------------------------
    */

    public function showTeachingGroup(Request $request, int $subjectId, StudentGroup $studentGroup)
    {
        abort_unless($request->user()->can('teacher-enrollments.view'), 403);

        $teacher = $request->user()->teacher;
        abort_unless($teacher, 403);

        $term = $this->currentTermOrFail();

        $schedules = ClassSchedule::query()
            ->where('academic_term_id', $term->id)
            ->where('teacher_id', $teacher->id)
            ->where('subject_id', $subjectId)
            ->where('is_active', true)
            ->whereHas('studentGroups', fn ($query) =>
                $query->where('student_groups.id', $studentGroup->id)
            )
            ->orderBy('day_of_week')
            ->orderBy('period_start')
            ->get();

        abort_if($schedules->isEmpty(), 403, 'ไม่พบรายวิชาที่ครูสอนในกลุ่มนี้');

        $students = $studentGroup->students()
            ->where('is_active', true)
            ->orderBy('student_code')
            ->get();

        $enrollments = StudentEnrollment::query()
            ->with(['enrollmentStatus', 'enrollmentType'])
            ->where('academic_term_id', $term->id)
            ->where('student_group_id', $studentGroup->id)
            ->whereIn('class_schedule_id', $schedules->pluck('id'))
            ->get()
            ->map(fn ($item) => [
                'id' => $item->id,
                'student_id' => $item->student_id,
                'class_schedule_id' => $item->class_schedule_id,
                'enrollment_status_code' => $item->enrollmentStatus?->code,
                'enrollment_status_name' => $item->enrollmentStatus?->name_th,
                'enrollment_type_name' => $item->enrollmentType?->name_th,
                'dropped_at' => $item->dropped_at,
            ]);

        return response()->json([
            'current_term' => $term,
            'group' => $studentGroup->load(['department', 'program', 'educationLevel']),
            'students' => $students,
            'class_schedule_ids' => $schedules->pluck('id')->values(),
            'enrollments' => $enrollments->values(),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Show Group
    |--------------------------------------------------------------------------
    */

    public function showGroup(Request $request, StudentGroup $studentGroup)
    {
        $user = $request->user();

        abort_unless(
            $user->can('teacher-enrollments.view'),
            403
        );

        $this->authorizeAdvisorGroup($request, $studentGroup);

        $currentTerm = AcademicTerm::query()
            ->with('academicYear')
            ->where('is_current', true)
            ->where('is_active', true)
            ->first();

        abort_unless($currentTerm, 404, 'ไม่พบภาคเรียนปัจจุบัน');

        $studyingStatusId = $this->enrollmentStatusId('studying');

        $students = $studentGroup->students()
            ->where('is_active', true)
            ->orderBy('student_code')
            ->get();

        $totalStudents = $students->count();

        /*
        |--------------------------------------------------------------------------
        | Raw Class Schedules
        |--------------------------------------------------------------------------
        | ดึงตารางสอนจริงของกลุ่มนี้ในภาคเรียนปัจจุบัน
        | แล้วค่อย group ตาม subject_id เพื่อไม่ให้รายวิชาซ้ำในหน้า SPA
        */

        $rawSchedules = ClassSchedule::query()
            ->with([
                'subject',
                'teacher',
            ])
            ->where('academic_term_id', $currentTerm->id)
            ->whereHas('studentGroups', function ($query) use ($studentGroup) {
                $query->where('student_groups.id', $studentGroup->id);
            })
            ->orderBy('day_of_week')
            ->orderBy('period_start')
            ->get();

        /*
        |--------------------------------------------------------------------------
        | Class Schedules Grouped By Subject
        |--------------------------------------------------------------------------
        | ถ้าวิชาเดียวกันมีหลายคาบ เช่น คาบ 1-2 และ 3-4
        | ให้แสดงในหน้า SPA เป็นรายวิชาเดียว
        | แต่ยังส่ง schedule_ids ทั้งหมดกลับไป เพื่อ bulk enroll ได้ครบทุกคาบ
        */

        $classSchedules = $rawSchedules
            ->groupBy('subject_id')
            ->map(function ($items) use (
                $studentGroup,
                $studyingStatusId,
                $totalStudents
            ) {
                $first = $items->first();

                $scheduleIds = $items
                    ->pluck('id')
                    ->values();

                $enrolledCount = StudentEnrollment::query()
                    ->where('academic_term_id', $first->academic_term_id)
                    ->where('student_group_id', $studentGroup->id)
                    ->whereIn('class_schedule_id', $scheduleIds)
                    ->where('enrollment_status_id', $studyingStatusId)
                    ->distinct('student_id')
                    ->count('student_id');

                $periodLabel = $items
                    ->map(function ($schedule) {
                        return "คาบ {$schedule->period_start}-{$schedule->period_end}";
                    })
                    ->unique()
                    ->values()
                    ->implode(', ');

                $teacherNames = $items
                    ->map(function ($schedule) {
                        return $schedule->teacher?->full_name;
                    })
                    ->filter()
                    ->unique()
                    ->values()
                    ->implode(', ');

                return [
                    'subject_id' => $first->subject_id,
                    'schedule_ids' => $scheduleIds,

                    'academic_term_id' => $first->academic_term_id,

                    'subject_code' => $first->subject?->subject_code,
                    'subject_name' => $first->subject?->name_th,

                    'teacher_name' => $teacherNames ?: null,

                    'period_label' => $periodLabel,

                    'enrolled_count' => $enrolledCount,
                    'total_students' => $totalStudents,
                ];
            })
            ->values();

        /*
        |--------------------------------------------------------------------------
        | Enrollments
        |--------------------------------------------------------------------------
        | ส่ง enrollment จริงทั้งหมดของกลุ่มนี้ใน term นี้
        | โดยอิง raw schedule ids ไม่ใช่ grouped subjects
        */

        $enrollments = StudentEnrollment::query()
            ->with([
                'enrollmentStatus',
                'enrollmentType',
            ])
            ->where('academic_term_id', $currentTerm->id)
            ->where('student_group_id', $studentGroup->id)
            ->whereIn(
                'class_schedule_id',
                $rawSchedules->pluck('id')
            )
            ->get()
            ->map(function ($enrollment) {
                return [
                    'id' => $enrollment->id,

                    'academic_term_id' => $enrollment->academic_term_id,

                    'student_id' => $enrollment->student_id,
                    'student_group_id' => $enrollment->student_group_id,

                    'subject_id' => $enrollment->subject_id,
                    'class_schedule_id' => $enrollment->class_schedule_id,

                    'enrollment_type_id' => $enrollment->enrollment_type_id,
                    'enrollment_type_code' => $enrollment->enrollmentType?->code,
                    'enrollment_type_name' => $enrollment->enrollmentType?->name_th,

                    'enrollment_status_id' => $enrollment->enrollment_status_id,
                    'enrollment_status_code' => $enrollment->enrollmentStatus?->code,
                    'enrollment_status_name' => $enrollment->enrollmentStatus?->name_th,
                    'enrollment_status_color' => $enrollment->enrollmentStatus?->color,

                    'enrolled_at' => $enrollment->enrolled_at,
                    'dropped_at' => $enrollment->dropped_at,

                    'remark' => $enrollment->remark,
                ];
            })
            ->values();

        return response()->json([
            'current_term' => $currentTerm,

            'group' => $studentGroup->load([
                'department',
                'program',
                'educationLevel',
            ]),

            'students' => $students,

            'class_schedules' => $classSchedules,

            'enrollments' => $enrollments,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Bulk Enroll
    |--------------------------------------------------------------------------
    */

    public function bulkEnroll(Request $request)
    {
        $user = $request->user();

        abort_unless(
            $user->can('teacher-enrollments.manage'),
            403
        );

        $validated = $request->validate([
            'student_group_id' => ['required', 'exists:student_groups,id'],
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['required', 'exists:students,id'],
            'class_schedule_ids' => ['required', 'array', 'min:1'],
            'class_schedule_ids.*' => ['required', 'exists:class_schedules,id'],
            'only_missing' => ['sometimes', 'boolean'],
        ]);

        $studentGroup = StudentGroup::findOrFail($validated['student_group_id']);
        $schedules = $this->authorizedSchedulesForGroup(
            $request, $studentGroup, $validated['class_schedule_ids']
        );

        $studyingStatusId = $this->enrollmentStatusId('studying');
        $normalTypeId = $this->enrollmentTypeId('normal');

        $studentIds = $studentGroup->students()
            ->whereIn('id', $validated['student_ids'])
            ->pluck('id')
            ->values();

        abort_if(
            $studentIds->count() !== count($validated['student_ids']),
            403,
            'พบนักเรียนที่ไม่อยู่ในกลุ่มเรียนนี้'
        );

        $teacher = $request->user()->teacher;
        $isAdvisor = $teacher->advisingGroups()
            ->where('student_groups.id', $studentGroup->id)
            ->exists();

        // ถ้าไม่ใช่ที่ปรึกษา ให้ทำได้เฉพาะเพิ่มแถวที่ยังไม่มีเสมอ
        // ไม่ปล่อยให้ผู้เรียก API เปลี่ยนสถานะ dropped ด้วยการไม่ส่ง only_missing
        $onlyMissing = !$isAdvisor || (bool) ($validated['only_missing'] ?? false);

        DB::transaction(function () use (
            $studentIds, $validated, $schedules, $studentGroup,
            $normalTypeId, $studyingStatusId, $onlyMissing
        ) {
            foreach ($studentIds as $studentId) {
                foreach (collect($validated['class_schedule_ids'])->unique() as $scheduleId) {
                    $schedule = $schedules->get($scheduleId);

                    $identity = [
                        'academic_term_id' => $schedule->academic_term_id,
                        'student_id' => $studentId,
                        'class_schedule_id' => $schedule->id,
                    ];

                    $values = [
                        'student_group_id' => $studentGroup->id,
                        'subject_id' => $schedule->subject_id,
                        'enrollment_type_id' => $normalTypeId,
                        'enrollment_status_id' => $studyingStatusId,
                        'enrolled_at' => now(),
                        'dropped_at' => null,
                        'remark' => null,
                    ];

                    if ($onlyMissing) {
                        StudentEnrollment::firstOrCreate($identity, $values);
                    } else {
                        // พฤติกรรมเดิมของกลุ่มที่ปรึกษายังคงใช้ updateOrCreate
                        StudentEnrollment::updateOrCreate($identity, $values);
                    }
                }
            }
        });

        return response()->json([
            'success' => true,
            'message' => 'ลงทะเบียนเรียนเรียบร้อยแล้ว',
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Bulk Drop
    |--------------------------------------------------------------------------
    */

    public function bulkDrop(Request $request)
    {
        $user = $request->user();

        abort_unless(
            $user->can('teacher-enrollments.drop'),
            403
        );

        $validated = $request->validate([
            'student_group_id' => ['required', 'exists:student_groups,id'],
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['required', 'exists:students,id'],
            'class_schedule_ids' => ['required', 'array', 'min:1'],
            'class_schedule_ids.*' => ['required', 'exists:class_schedules,id'],
        ]);

        $studentGroup = StudentGroup::findOrFail($validated['student_group_id']);
        $schedules = $this->authorizedSchedulesForGroup(
            $request, $studentGroup, $validated['class_schedule_ids']
        );

        $droppedStatusId = $this->enrollmentStatusId('dropped');
        $studyingStatusId = $this->enrollmentStatusId('studying');

        $studentIds = $studentGroup->students()
            ->whereIn('id', $validated['student_ids'])
            ->pluck('id')
            ->values();

        abort_if(
            $studentIds->count() !== count($validated['student_ids']),
            403,
            'พบนักเรียนที่ไม่อยู่ในกลุ่มเรียนนี้'
        );

        $scheduleIds = $schedules->keys();

        StudentEnrollment::query()
            ->where('student_group_id', $studentGroup->id)
            ->whereIn('student_id', $studentIds)
            ->whereIn('class_schedule_id', $scheduleIds)
            ->where('enrollment_status_id', $studyingStatusId)
            ->update([
                'enrollment_status_id' => $droppedStatusId,
                'dropped_at' => now(),
            ]);

        return response()->json([
            'success' => true,
            'message' => 'ถอนรายวิชาเรียบร้อยแล้ว',
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Bulk Restore
    |--------------------------------------------------------------------------
    */

    public function bulkRestore(Request $request)
    {
        $user = $request->user();

        abort_unless(
            $user->can('teacher-enrollments.restore'),
            403
        );

        $validated = $request->validate([
            'student_group_id' => ['required', 'exists:student_groups,id'],
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['required', 'exists:students,id'],
            'class_schedule_ids' => ['required', 'array', 'min:1'],
            'class_schedule_ids.*' => ['required', 'exists:class_schedules,id'],
        ]);

        $studentGroup = StudentGroup::findOrFail($validated['student_group_id']);
        $schedules = $this->authorizedSchedulesForGroup(
            $request, $studentGroup, $validated['class_schedule_ids']
        );

        $studyingStatusId = $this->enrollmentStatusId('studying');
        $droppedStatusId = $this->enrollmentStatusId('dropped');

        $studentIds = $studentGroup->students()
            ->whereIn('id', $validated['student_ids'])
            ->pluck('id')
            ->values();

        abort_if(
            $studentIds->count() !== count($validated['student_ids']),
            403,
            'พบนักเรียนที่ไม่อยู่ในกลุ่มเรียนนี้'
        );

        $scheduleIds = $schedules->keys();

        StudentEnrollment::query()
            ->where('student_group_id', $studentGroup->id)
            ->whereIn('student_id', $studentIds)
            ->whereIn('class_schedule_id', $scheduleIds)
            ->where('enrollment_status_id', $droppedStatusId)
            ->update([
                'enrollment_status_id' => $studyingStatusId,
                'dropped_at' => null,
            ]);

        return response()->json([
            'success' => true,
            'message' => 'คืนสถานะรายวิชาเรียบร้อยแล้ว',
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Resolve eligible schedules: advisor-group OR own teaching schedules
    |--------------------------------------------------------------------------
    | ป้องกันการส่ง student_group_id / class_schedule_ids ของบุคคลอื่น
    | ตรวจทุก schedule ทั้งกลุ่มเรียนและภาคเรียนปัจจุบัน
    */

    private function authorizedSchedulesForGroup(
        Request $request,
        StudentGroup $studentGroup,
        array $scheduleIds
    ) {
        $teacher = $request->user()->teacher;
        abort_unless($teacher, 403);

        $term = $this->currentTermOrFail();

        $isAdvisor = $teacher->advisingGroups()
            ->where('student_groups.id', $studentGroup->id)
            ->exists();

        $uniqueIds = collect($scheduleIds)->map(fn ($id) => (int) $id)
            ->unique()->values();

        $query = ClassSchedule::query()
            ->whereIn('id', $uniqueIds)
            ->where('academic_term_id', $term->id)
            ->whereHas('studentGroups', fn ($query) =>
                $query->where('student_groups.id', $studentGroup->id)
            );

        if (!$isAdvisor) {
            $query->where('teacher_id', $teacher->id)
                ->where('is_active', true);
        }

        $schedules = $query->get()->keyBy('id');

        abort_if(
            $schedules->count() !== $uniqueIds->count(),
            403,
            'ไม่มีสิทธิ์จัดการรายวิชาหรือกลุ่มเรียนที่เลือก'
        );

        return $schedules;
    }

    private function currentTermOrFail(): AcademicTerm
    {
        $term = AcademicTerm::query()
            ->with('academicYear')
            ->where('is_current', true)
            ->where('is_active', true)
            ->first();

        abort_unless($term, 404, 'ไม่พบภาคเรียนปัจจุบัน');

        return $term;
    }

    /*
    |--------------------------------------------------------------------------
    | Authorize Advisor Group
    |--------------------------------------------------------------------------
    */

    private function authorizeAdvisorGroup(Request $request, StudentGroup $studentGroup): void
    {
        $teacher = $request->user()->teacher;

        abort_unless($teacher, 403);

        $canAccess = $teacher->advisingGroups()
            ->where('student_groups.id', $studentGroup->id)
            ->exists();

        abort_unless($canAccess, 403);
    }

    private function enrollmentStatusId(string $code): int
    {
        return EnrollmentStatus::query()
            ->where('code', $code)
            ->valueOrFail('id');
    }

    private function enrollmentTypeId(string $code): int
    {
        return EnrollmentType::query()
            ->where('code', $code)
            ->valueOrFail('id');
    }
}
