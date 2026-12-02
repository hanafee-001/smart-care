<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\ClassSchedule;
use App\Models\StudentGroup;
use App\Models\Subject;
use App\Models\Teacher;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ClassScheduleController extends Controller
{
    public function __construct()
    {
        $this->middleware('role:programmer|admin');
        $this->middleware('permission:schedules.view')->only(['index']);
        $this->middleware('permission:schedules.create')->only(['store']);
        $this->middleware('permission:schedules.edit')->only(['update']);
        $this->middleware('permission:schedules.delete')->only(['destroy']);
    }

    public function index(Request $request)
    {
        $search = $request->get('search');
        $viewMode = $request->get('view_mode', 'grid');

        $currentTerm = AcademicTerm::query()
            ->where('is_current', true)
            ->first();

        $academicTermId = $request->integer(
            'academic_term_id',
            $currentTerm?->id
        );

        $teacherId = $request->integer('teacher_id') ?: null;
        $studentGroupId = $request->integer('student_group_id') ?: null;
        $dayOfWeek = $request->integer('day_of_week') ?: null;

        $classSchedules = ClassSchedule::query()
            ->with([
                'academicTerm.academicYear',
                'subject',
                'teacher.department',
                'studentGroups.department',
                'studentGroups.program',
                'studentGroups.educationLevel',
            ])
            ->when($academicTermId, function ($query) use ($academicTermId) {
                $query->where('academic_term_id', $academicTermId);
            })
            ->when($teacherId, function ($query) use ($teacherId) {
                $query->where('teacher_id', $teacherId);
            })
            ->when($studentGroupId, function ($query) use ($studentGroupId) {
                $query->whereHas('studentGroups', function ($q) use ($studentGroupId) {
                    $q->where('student_groups.id', $studentGroupId);
                });
            })
            ->when($dayOfWeek, function ($query) use ($dayOfWeek) {
                $query->where('day_of_week', $dayOfWeek);
            })
            ->when($search, function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query
                        ->whereHas('subject', function ($q) use ($search) {
                            $q->where('subject_code', 'like', "%{$search}%")
                                ->orWhere('name_th', 'like', "%{$search}%");
                        })
                        ->orWhereHas('teacher', function ($q) use ($search) {
                            $q->where('first_name', 'like', "%{$search}%")
                                ->orWhere('last_name', 'like', "%{$search}%");
                        })
                        ->orWhereHas('studentGroups', function ($q) use ($search) {
                            $q->where('group_code', 'like', "%{$search}%");
                        });
                });
            })
            ->orderBy('day_of_week')
            ->orderBy('period_start')
            ->paginate(10)
            ->withQueryString();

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
            ->whereIn('status', ['active'])
            ->orderBy('subject_code')
            ->get();

        $teachers = Teacher::query()
            ->with('department')
            ->where('is_active', true)
            ->orderBy('first_name')
            ->orderBy('last_name')
            ->get();

        return Inertia::render('ClassSchedules/Index', [
            'classSchedules' => $classSchedules,

            'filters' => [
                'search' => $search,
                'view_mode' => $viewMode,
                'academic_term_id' => $academicTermId,
                'student_group_id' => $studentGroupId,
                'teacher_id' => $teacherId,
                'day_of_week' => $dayOfWeek,
            ],

            'currentTermId' => $currentTerm?->id,
            'academicTerms' => $academicTerms,
            'studentGroups' => $studentGroups,
            'subjects' => $subjects,
            'teachers' => $teachers,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validateData($request);
        $this->validateScheduleConflict($request);

        $studentGroupIds = $validated['student_group_ids'] ?? [];
        unset($validated['student_group_ids']);

        $classSchedule = ClassSchedule::create($validated);
        $classSchedule->studentGroups()->sync($studentGroupIds);

        return redirect()
            ->route('admin.class-schedules.index')
            ->with('success', 'เพิ่มตารางสอนเรียบร้อยแล้ว');
    }

    public function update(Request $request, ClassSchedule $classSchedule)
    {
        $validated = $this->validateData($request);

        $this->validateScheduleConflict($request, $classSchedule->id);

        $studentGroupIds = $validated['student_group_ids'] ?? [];
        unset($validated['student_group_ids']);

        $classSchedule->update($validated);
        $classSchedule->studentGroups()->sync($studentGroupIds);

        return redirect()
            ->route('admin.class-schedules.index')
            ->with('success', 'แก้ไขตารางสอนเรียบร้อยแล้ว');
    }

    public function destroy(ClassSchedule $classSchedule)
    {
        $classSchedule->delete();

        return redirect()
            ->route('admin.class-schedules.index')
            ->with('success', 'ลบตารางสอนเรียบร้อยแล้ว');
    }

    private function validateData(Request $request): array
    {
        return $request->validate([
            'academic_term_id' => ['required', 'exists:academic_terms,id'],
            'subject_id' => ['required', 'exists:subjects,id'],
            'teacher_id' => ['required', 'exists:teachers,id'],

            'student_group_ids' => ['required', 'array', 'min:1'],
            'student_group_ids.*' => ['exists:student_groups,id'],

            'day_of_week' => ['required', 'integer', 'between:1,7'],
            'period_start' => ['nullable', 'integer'],
            'period_end' => ['nullable', 'integer'],
            'start_time' => ['nullable', 'date_format:H:i'],
            'end_time' => ['nullable', 'date_format:H:i'],
            'room' => ['nullable', 'string', 'max:100'],
            'status' => ['required', 'string', 'max:50'],
            'is_active' => ['nullable', 'boolean'],
            'description' => ['nullable', 'string'],
        ]);
    }

    private function validateScheduleConflict(Request $request, ?int $ignoreId = null)
    {
        $baseQuery = ClassSchedule::query()
            ->where('academic_term_id', $request->academic_term_id)
            ->where('day_of_week', $request->day_of_week)
            ->where('period_start', '<=', $request->period_end)
            ->where('period_end', '>=', $request->period_start)
            ->when($ignoreId, fn($q) => $q->where('id', '!=', $ignoreId));

        $teacherConflict = (clone $baseQuery)
            ->where('teacher_id', $request->teacher_id)
            ->exists();

        if ($teacherConflict) {
            back()
                ->withErrors([
                    'teacher_id' => 'ครูผู้สอนมีตารางสอนซ้อนในวันและช่วงคาบนี้',
                ])
                ->withInput()
                ->throwResponse();
        }

        $groupConflict = (clone $baseQuery)
            ->whereHas('studentGroups', function ($q) use ($request) {
                $q->whereIn('student_groups.id', $request->student_group_ids ?? []);
            })
            ->exists();

        if ($groupConflict) {
            back()
                ->withErrors([
                    'student_group_ids' => 'มีกลุ่มเรียนที่มีตารางเรียนซ้อนในวันและช่วงคาบนี้',
                ])
                ->withInput()
                ->throwResponse();
        }
    }
}
