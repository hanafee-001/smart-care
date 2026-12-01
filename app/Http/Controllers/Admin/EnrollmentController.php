<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\ClassSchedule;
use App\Models\Department;
use App\Models\EnrollmentStatus;
use App\Models\EnrollmentType;
use App\Models\StudentEnrollment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class EnrollmentController extends Controller
{
    public function __construct()
    {
        $this->middleware('role:programmer|admin');
        $this->middleware('permission:enrollments.view')->only([
            'index',
            'schedulesByTeacher',
        ]);

        $this->middleware('permission:enrollments.create')->only([
            'store',
            'bulkStore',
            'bulkStoreSelected',
        ]);

        $this->middleware('permission:enrollments.edit')->only([
            'update',
            'drop',
            'restore',
        ]);

        $this->middleware('permission:enrollments.delete')->only([
            'destroy',
        ]);
    }

    public function index(Request $request)
    {
        $currentAcademicTerm = AcademicTerm::with('academicYear')
            ->where('is_current', true)
            ->where('is_active', true)
            ->first();

        $academicTerms = AcademicTerm::with('academicYear')
            ->where('is_active', true)
            ->orderByDesc('id')
            ->get();

        $departments = Department::with([
            'teachers' => function ($query) {
                $query->where('is_active', true)
                    ->orderBy('first_name')
                    ->orderBy('last_name');
            },
        ])
            ->where('is_active', true)
            ->orderBy('name_th')
            ->get();

        return Inertia::render('Enrollments/Index', [
            'currentAcademicTerm' => $currentAcademicTerm,
            'academicTerms' => $academicTerms,
            'departments' => $departments,

            'enrollmentTypes' => EnrollmentType::where('is_active', true)
                ->orderBy('sort_order')
                ->get(),

            'enrollmentStatuses' => EnrollmentStatus::where('is_active', true)
                ->orderBy('sort_order')
                ->get(),

            'filters' => [
                'academic_term_id' => $request->get(
                    'academic_term_id',
                    $currentAcademicTerm?->id
                ),
            ],
        ]);
    }

    public function schedulesByTeacher(Request $request)
    {
        $validated = $request->validate([
            'academic_term_id' => ['required', 'exists:academic_terms,id'],
            'teacher_id' => ['required', 'exists:teachers,id'],
        ]);

        $schedules = ClassSchedule::with([
            'subject',
            'teacher',
            'studentGroups.students',
            'studentGroups.program',
            'studentGroups.educationLevel',
            'enrollments.enrollmentType',
            'enrollments.enrollmentStatus',
        ])
            ->where('academic_term_id', $validated['academic_term_id'])
            ->where('teacher_id', $validated['teacher_id'])
            ->where('is_active', true)
            ->orderBy('subject_id')
            ->orderBy('day_of_week')
            ->orderBy('period_start')
            ->get();

        return response()->json(
            $this->buildOfferingsFromSchedules($schedules)
        );
    }

    private function buildOfferingsFromSchedules($schedules)
    {
        return $schedules
            ->groupBy(function ($schedule) {
                return $this->makeOfferingKey($schedule);
            })
            ->map(function ($items) {
                $first = $items->first();

                $studentGroups = $items
                    ->flatMap(fn($schedule) => $schedule->studentGroups)
                    ->unique('id')
                    ->sortBy('id')
                    ->values();

                $scheduleIds = $items->pluck('id')->values();

                $enrollments = $items
                    ->flatMap(fn($schedule) => $schedule->enrollments)
                    ->unique('id')
                    ->values();

                $totalStudents = $studentGroups
                    ->flatMap(fn ($group) => $group->students)
                    ->unique('id')
                    ->count();

                $enrolledStudents = $enrollments
                    ->whereNull('dropped_at')
                    ->pluck('student_id')
                    ->unique()
                    ->count();

                $remainingStudents = max($totalStudents - $enrolledStudents, 0);

                $enrollmentProgress = $totalStudents > 0
                    ? round(($enrolledStudents / $totalStudents) * 100)
                    : 0;

                $enrollmentStatus = match (true) {
                    $totalStudents === 0 => 'no_students',
                    $enrolledStudents === 0 => 'not_started',
                    $enrolledStudents < $totalStudents => 'in_progress',
                    default => 'completed',
                };

                return [
                    'key' => $this->makeOfferingKey($first),

                    'academic_term_id' => $first->academic_term_id,
                    'subject_id' => $first->subject_id,
                    'teacher_id' => $first->teacher_id,

                    'subject' => $first->subject,
                    'teacher' => $first->teacher,
                    'student_groups' => $studentGroups,

                    'class_schedule_ids' => $scheduleIds,

                    'schedules' => $items->map(function ($schedule) {
                        return [
                            'id' => $schedule->id,
                            'day_of_week' => $schedule->day_of_week,
                            'period_start' => $schedule->period_start,
                            'period_end' => $schedule->period_end,
                            'room' => $schedule->room,
                            'student_group_ids' => $schedule->studentGroups
                                ->pluck('id')
                                ->sort()
                                ->values(),
                        ];
                    })->values(),

                    'enrollments' => $enrollments,

                    'enrolled_student_ids' => $enrollments
                        ->pluck('student_id')
                        ->unique()
                        ->values(),

                    'enrolled_count' => $enrollments
                        ->pluck('student_id')
                        ->unique()
                        ->count(),

                    'total_students' => $totalStudents,
                    'enrolled_students' => $enrolledStudents,
                    'remaining_students' => $remainingStudents,
                    'enrollment_progress' => $enrollmentProgress,
                    'enrollment_status' => $enrollmentStatus,
                ];
            })
            ->values();
    }

    private function makeOfferingKey(ClassSchedule $schedule): string
    {
        $groupIds = $schedule->studentGroups
            ->pluck('id')
            ->sort()
            ->values()
            ->implode('_');

        return implode('-', [
            $schedule->academic_term_id,
            $schedule->subject_id,
            $schedule->teacher_id,
            $groupIds,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'academic_term_id' => ['required', 'exists:academic_terms,id'],
            'student_id' => ['required', 'exists:students,id'],
            'student_group_id' => ['required', 'exists:student_groups,id'],
            'subject_id' => ['required', 'exists:subjects,id'],
            'class_schedule_id' => ['required', 'exists:class_schedules,id'],
            'enrollment_type_id' => ['nullable', 'exists:enrollment_types,id'],
            'enrollment_status_id' => ['nullable', 'exists:enrollment_statuses,id'],
            'enrolled_at' => ['nullable', 'date'],
            'dropped_at' => ['nullable', 'date', 'after_or_equal:enrolled_at'],
            'remark' => ['nullable', 'string'],
        ]);

        $exists = StudentEnrollment::where('student_id', $validated['student_id'])
            ->where('class_schedule_id', $validated['class_schedule_id'])
            ->exists();

        if ($exists) {
            return back()->withErrors([
                'student_id' => 'นักเรียนคนนี้ลงทะเบียนในตารางสอนนี้แล้ว',
            ])->withInput();
        }

        StudentEnrollment::create($validated);

        return back()->with('success', 'เพิ่มข้อมูลการลงทะเบียนเรียบร้อยแล้ว');
    }

    public function update(Request $request, StudentEnrollment $enrollment)
    {
        $validated = $request->validate([
            'academic_term_id' => ['required', 'exists:academic_terms,id'],
            'student_id' => ['required', 'exists:students,id'],
            'student_group_id' => ['required', 'exists:student_groups,id'],
            'subject_id' => ['required', 'exists:subjects,id'],
            'class_schedule_id' => ['required', 'exists:class_schedules,id'],
            'enrollment_type_id' => ['nullable', 'exists:enrollment_types,id'],
            'enrollment_status_id' => ['nullable', 'exists:enrollment_statuses,id'],
            'enrolled_at' => ['nullable', 'date'],
            'dropped_at' => ['nullable', 'date', 'after_or_equal:enrolled_at'],
            'remark' => ['nullable', 'string'],
        ]);

        $exists = StudentEnrollment::where('student_id', $validated['student_id'])
            ->where('class_schedule_id', $validated['class_schedule_id'])
            ->where('id', '!=', $enrollment->id)
            ->exists();

        if ($exists) {
            return back()->withErrors([
                'student_id' => 'นักเรียนคนนี้ลงทะเบียนในตารางสอนนี้แล้ว',
            ])->withInput();
        }

        $enrollment->update($validated);

        return back()->with('success', 'แก้ไขข้อมูลการลงทะเบียนเรียบร้อยแล้ว');
    }

    public function destroy(StudentEnrollment $enrollment)
    {
        $enrollment->delete();

        return back()->with('success', 'ลบข้อมูลการลงทะเบียนเรียบร้อยแล้ว');
    }

    public function bulkStore(Request $request)
    {
        $validated = $request->validate([
            'class_schedule_id' => ['nullable', 'exists:class_schedules,id'],
            'class_schedule_ids' => ['nullable', 'array'],
            'class_schedule_ids.*' => ['exists:class_schedules,id'],
            'enrollment_type_id' => ['nullable', 'exists:enrollment_types,id'],
            'enrollment_status_id' => ['nullable', 'exists:enrollment_statuses,id'],
        ]);

        $classScheduleIds = collect($validated['class_schedule_ids'] ?? [])
            ->when(
                !empty($validated['class_schedule_id']),
                fn($collection) => $collection->push($validated['class_schedule_id'])
            )
            ->unique()
            ->values();

        if ($classScheduleIds->isEmpty()) {
            return back()->withErrors([
                'class_schedule_id' => 'กรุณาเลือกชุดเปิดสอน',
            ]);
        }

        $classSchedules = ClassSchedule::with([
            'studentGroups.students',
            'subject',
        ])
            ->whereIn('id', $classScheduleIds)
            ->get();

        if ($classSchedules->isEmpty()) {
            return back()->withErrors([
                'class_schedule_id' => 'ไม่พบตารางสอนที่เลือก',
            ]);
        }

        $created = 0;
        $skipped = 0;

        DB::transaction(function () use (
            $classSchedules,
            $validated,
            &$created,
            &$skipped
        ) {
            foreach ($classSchedules as $classSchedule) {
                if ($classSchedule->studentGroups->isEmpty()) {
                    continue;
                }

                foreach ($classSchedule->studentGroups as $group) {
                    foreach ($group->students as $student) {
                        $enrollment = StudentEnrollment::firstOrCreate(
                            [
                                'student_id' => $student->id,
                                'class_schedule_id' => $classSchedule->id,
                            ],
                            [
                                'academic_term_id' => $classSchedule->academic_term_id,
                                'student_group_id' => $group->id,
                                'subject_id' => $classSchedule->subject_id,
                                'enrollment_type_id' => $validated['enrollment_type_id'] ?? null,
                                'enrollment_status_id' => $validated['enrollment_status_id'] ?? null,
                                'enrolled_at' => now(),
                            ]
                        );

                        $enrollment->wasRecentlyCreated
                            ? $created++
                            : $skipped++;
                    }
                }
            }
        });

        return back()->with(
            'success',
            "ลงทะเบียนสำเร็จ {$created} รายการ / ข้ามข้อมูลซ้ำ {$skipped} รายการ"
        );
    }

    public function bulkStoreSelected(Request $request)
    {
        $validated = $request->validate([
            'class_schedule_id' => ['nullable', 'exists:class_schedules,id'],
            'class_schedule_ids' => ['nullable', 'array'],
            'class_schedule_ids.*' => ['exists:class_schedules,id'],
            'student_group_id' => ['required', 'exists:student_groups,id'],
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['exists:students,id'],
            'enrollment_type_id' => ['nullable', 'exists:enrollment_types,id'],
            'enrollment_status_id' => ['nullable', 'exists:enrollment_statuses,id'],
        ]);

        $classScheduleIds = collect($validated['class_schedule_ids'] ?? [])
            ->when(
                !empty($validated['class_schedule_id']),
                fn($collection) => $collection->push($validated['class_schedule_id'])
            )
            ->unique()
            ->values();

        if ($classScheduleIds->isEmpty()) {
            return back()->withErrors([
                'class_schedule_id' => 'กรุณาเลือกชุดเปิดสอน',
            ]);
        }

        $classSchedules = ClassSchedule::whereIn('id', $classScheduleIds)->get();

        if ($classSchedules->isEmpty()) {
            return back()->withErrors([
                'class_schedule_id' => 'ไม่พบตารางสอนที่เลือก',
            ]);
        }

        $created = 0;
        $skipped = 0;

        DB::transaction(function () use (
            $validated,
            $classSchedules,
            &$created,
            &$skipped
        ) {
            foreach ($classSchedules as $classSchedule) {
                foreach ($validated['student_ids'] as $studentId) {
                    $enrollment = StudentEnrollment::firstOrCreate(
                        [
                            'student_id' => $studentId,
                            'class_schedule_id' => $classSchedule->id,
                        ],
                        [
                            'academic_term_id' => $classSchedule->academic_term_id,
                            'student_group_id' => $validated['student_group_id'],
                            'subject_id' => $classSchedule->subject_id,
                            'enrollment_type_id' => $validated['enrollment_type_id'] ?? null,
                            'enrollment_status_id' => $validated['enrollment_status_id'] ?? null,
                            'enrolled_at' => now(),
                        ]
                    );

                    $enrollment->wasRecentlyCreated
                        ? $created++
                        : $skipped++;
                }
            }
        });

        return back()->with(
            'success',
            "ลงทะเบียนสำเร็จ {$created} รายการ / ข้ามข้อมูลซ้ำ {$skipped} รายการ"
        );
    }

    public function drop(StudentEnrollment $enrollment)
    {
        $droppedStatus = EnrollmentStatus::where('code', 'dropped')
            ->where('is_active', true)
            ->firstOrFail();

        $enrollment->update([
            'enrollment_status_id' => $droppedStatus->id,
            'dropped_at' => now(),
        ]);

        return back()->with('success', 'ถอนการลงทะเบียนเรียบร้อยแล้ว');
    }

    public function restore(StudentEnrollment $enrollment)
    {
        $studyingStatus = EnrollmentStatus::where('code', 'studying')
            ->where('is_active', true)
            ->firstOrFail();

        $enrollment->update([
            'enrollment_status_id' => $studyingStatus->id,
            'dropped_at' => null,
        ]);

        return back()->with('success', 'กลับมาลงทะเบียนเรียบร้อยแล้ว');
    }
}
