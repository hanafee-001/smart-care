<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\ClassSchedule;
use App\Models\StudentGroup;
use App\Models\Subject;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class TeacherClassScheduleController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $teacher = $user->teacher()
            ->with('department')
            ->first();

        abort_unless($teacher, 403, 'ไม่พบข้อมูลครูผู้สอนของบัญชีนี้');

        $currentTerm = AcademicTerm::query()
            ->where('is_current', true)
            ->first();

        $academicTermId = $request->integer(
            'academic_term_id',
            $currentTerm?->id
        );

        $classSchedules = ClassSchedule::query()
            ->with([
                'academicTerm.academicYear',
                'subject',
                'teacher.department',
                'studentGroups.department',
                'studentGroups.program',
                'studentGroups.educationLevel',
            ])
            ->where('teacher_id', $teacher->id)
            ->when($academicTermId, function ($query) use ($academicTermId) {
                $query->where('academic_term_id', $academicTermId);
            })
            ->orderBy('day_of_week')
            ->orderBy('period_start')
            ->get();

        $academicTerms = AcademicTerm::query()
            ->with('academicYear')
            ->where('is_active', true)
            ->orderByDesc('is_current')
            ->orderByDesc('id')
            ->get();

        $studentGroups = StudentGroup::query()
            ->with([
                'department',
                'program',
                'educationLevel',
            ])
            ->leftJoin(
                'education_levels',
                'student_groups.education_level_id',
                '=',
                'education_levels.id'
            )
            ->leftJoin(
                'programs',
                'student_groups.program_id',
                '=',
                'programs.id'
            )
            ->select('student_groups.*')
            ->where('student_groups.is_active', true)
            ->where('student_groups.status', 'studying')
            ->orderBy('education_levels.sort_order')
            ->orderBy('programs.name_th')
            ->orderBy('student_groups.room')
            ->get();

        $subjects = Subject::query()
            ->where('status', 'active')
            ->orderBy('subject_code')
            ->get();

        return response()->json([
            'teacher' => $teacher,
            'current_term_id' => $academicTermId,
            'academic_terms' => $academicTerms,
            'student_groups' => $studentGroups,
            'subjects' => $subjects,
            'class_schedules' => $classSchedules,
        ]);
    }

    public function store(Request $request)
    {
        $teacher = $this->currentTeacher($request);
        $validated = $this->validatedData($request);

        return DB::transaction(function () use ($validated, $teacher) {
            $studentGroupIds = $validated['student_group_ids'];
            unset($validated['student_group_ids']);

            $validated['teacher_id'] = $teacher->id;

            $classSchedule = ClassSchedule::query()->create($validated);
            $classSchedule->studentGroups()->sync($studentGroupIds);

            return response()->json([
                'message' => 'บันทึกตารางสอนเรียบร้อยแล้ว',
                'class_schedule' => $classSchedule->load([
                    'academicTerm.academicYear',
                    'subject',
                    'teacher.department',
                    'studentGroups.educationLevel',
                    'studentGroups.program',
                    'studentGroups.department',
                ]),
            ], 201);
        });
    }

    public function update(Request $request, ClassSchedule $classSchedule)
    {
        $teacher = $this->currentTeacher($request);
        $this->authorizeOwner($classSchedule, $teacher->id);

        $validated = $this->validatedData($request);

        return DB::transaction(function () use ($classSchedule, $validated) {
            $studentGroupIds = $validated['student_group_ids'];
            unset($validated['student_group_ids']);

            // teacher_id ห้ามรับจาก frontend เด็ดขาด
            unset($validated['teacher_id']);

            $classSchedule->update($validated);
            $classSchedule->studentGroups()->sync($studentGroupIds);

            return response()->json([
                'message' => 'แก้ไขตารางสอนเรียบร้อยแล้ว',
                'class_schedule' => $classSchedule->fresh()->load([
                    'academicTerm.academicYear',
                    'subject',
                    'teacher.department',
                    'studentGroups.educationLevel',
                    'studentGroups.program',
                    'studentGroups.department',
                ]),
            ]);
        });
    }

    public function destroy(Request $request, ClassSchedule $classSchedule)
    {
        $teacher = $this->currentTeacher($request);
        $this->authorizeOwner($classSchedule, $teacher->id);

        DB::transaction(function () use ($classSchedule) {
            $classSchedule->studentGroups()->detach();
            $classSchedule->delete();
        });

        return response()->json([
            'message' => 'ลบตารางสอนเรียบร้อยแล้ว',
        ]);
    }

    private function validatedData(Request $request): array
    {
        return $request->validate([
            'academic_term_id' => ['required', 'exists:academic_terms,id'],
            'student_group_ids' => ['required', 'array', 'min:1'],
            'student_group_ids.*' => ['integer', 'exists:student_groups,id'],
            'subject_id' => ['required', 'exists:subjects,id'],
            'day_of_week' => ['required', 'integer', 'between:1,7'],
            'period_start' => ['required', 'integer', 'min:1', 'max:20'],
            'period_end' => ['required', 'integer', 'min:1', 'max:20', 'gte:period_start'],
            'room' => ['nullable', 'string', 'max:100'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'is_active' => ['boolean'],
            'description' => ['nullable', 'string'],
        ]);
    }

    private function currentTeacher(Request $request)
    {
        $teacher = $request->user()?->teacher;

        abort_unless($teacher, 403, 'ไม่พบข้อมูลครูที่ผูกกับบัญชีผู้ใช้นี้');

        return $teacher;
    }

    private function authorizeOwner(ClassSchedule $classSchedule, int $teacherId): void
    {
        abort_unless(
            (int) $classSchedule->teacher_id === (int) $teacherId,
            403,
            'ไม่สามารถจัดการตารางสอนของครูท่านอื่นได้'
        );
    }
}
