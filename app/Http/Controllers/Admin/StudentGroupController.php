<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\Department;
use App\Models\EducationLevel;
use App\Models\Program;
use App\Models\StudentGroup;
use App\Models\Teacher;
use Illuminate\Http\Request;
use Inertia\Inertia;

class StudentGroupController extends Controller
{
    public function __construct()
    {
        $this->middleware('role:programmer|admin');
        $this->middleware('permission:groups.view')->only(['index']);
        $this->middleware('permission:groups.create')->only(['store']);
        $this->middleware('permission:groups.edit')->only(['update']);
        $this->middleware('permission:groups.delete')->only(['destroy']);
    }


    public function index(Request $request)
    {
        $search = $request->input('search');
        $departmentId = $request->input('department_id');

        $groups = StudentGroup::query()
            ->with([
                'department:id,name_th,short_name_th',
                'educationLevel:id,name_th,short_name_th,name_en,short_name_en',
                'program:id,name_th,short_name_th,name_en,short_name_en,department_id,education_level_id',
                'entryAcademicYear:id,name_th',
                'advisors:id,prefix,first_name,last_name,department_id',
                'advisors.department:id,name_th,short_name_th',
            ])
            ->when($departmentId, function ($query, $departmentId) {
                $query->where('department_id', $departmentId);
            })
            ->when($search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('room', 'like', "%{$search}%")
                        ->orWhere('group_code', 'like', "%{$search}%")
                        ->orWhereHas('department', function ($q) use ($search) {
                            $q->where('name_th', 'like', "%{$search}%")
                                ->orWhere('short_name_th', 'like', "%{$search}%");
                        })
                        ->orWhereHas('program', function ($q) use ($search) {
                            $q->where('name_th', 'like', "%{$search}%")
                                ->orWhere('short_name_th', 'like', "%{$search}%")
                                ->orWhere('name_en', 'like', "%{$search}%")
                                ->orWhere('short_name_en', 'like', "%{$search}%");
                        })
                        ->orWhereHas('educationLevel', function ($q) use ($search) {
                            $q->where('name_th', 'like', "%{$search}%")
                                ->orWhere('short_name_th', 'like', "%{$search}%");
                        });
                });
            })
            ->orderBy('department_id')
            ->orderBy('education_level_id')
            ->orderBy('group_code')
            ->orderBy('room')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Groups/Index', [
            'groups' => $groups,

            'departments' => Department::query()
                ->where('is_active', true)
                ->orderBy('name_th')
                ->get(['id', 'name_th', 'short_name_th']),

            'educationLevels' => EducationLevel::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->get([
                    'id',
                    'name_th',
                    'short_name_th',
                    'name_en',
                    'short_name_en',
                ]),

            'programs' => Program::query()
                ->where('is_active', true)
                ->orderBy('name_th')
                ->get([
                    'id',
                    'department_id',
                    'education_level_id',
                    'name_th',
                    'short_name_th',
                    'name_en',
                    'short_name_en',
                ]),

            'academicYears' => AcademicYear::query()
                ->orderByDesc('name_th')
                ->get(['id', 'name_th']),

            'teachers' => Teacher::query()
                ->with('department:id,name_th,short_name_th')
                ->where('is_active', true)
                ->orderBy('department_id')
                ->orderBy('first_name')
                ->get([
                    'id',
                    'prefix',
                    'first_name',
                    'last_name',
                    'department_id',
                ]),

            'filters' => [
                'search' => $search,
                'department_id' => $departmentId,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'group_code' => ['nullable', 'string', 'max:20', 'unique:student_groups,group_code'],
            'department_id' => ['required', 'exists:departments,id'],
            'education_level_id' => ['required', 'exists:education_levels,id'],
            'program_id' => ['required', 'exists:programs,id'],
            'entry_academic_year_id' => ['required', 'exists:academic_years,id'],
            'room' => ['required', 'integer', 'min:1', 'max:99'],
            'status' => ['required', 'in:studying,graduated,inactive'],
            'advisor_ids' => ['nullable', 'array'],
            'advisor_ids.*' => ['exists:teachers,id'],
            'primary_advisor_id' => ['nullable', 'exists:teachers,id'],
            'is_active' => ['boolean'],
            'description' => ['nullable', 'string'],
        ]);

        $advisorIds = $validated['advisor_ids'] ?? [];
        $primaryAdvisorId = $validated['primary_advisor_id'] ?? null;

        unset($validated['advisor_ids'], $validated['primary_advisor_id']);

        $validated['is_active'] = $request->boolean('is_active');

        $group = StudentGroup::create($validated);

        $this->syncAdvisors($group, $advisorIds, $primaryAdvisorId);

        return redirect()
            ->route('admin.groups.index')
            ->with('success', 'เพิ่มกลุ่มเรียนเรียบร้อยแล้ว');
    }

    public function update(Request $request, StudentGroup $group)
    {
        $validated = $request->validate([
            'group_code' => [
                'nullable',
                'string',
                'max:50',
                'unique:student_groups,group_code,' . $group->id,
            ],
            'department_id' => ['required', 'exists:departments,id'],
            'education_level_id' => ['required', 'exists:education_levels,id'],
            'program_id' => ['required', 'exists:programs,id'],
            'entry_academic_year_id' => ['required', 'exists:academic_years,id'],
            'room' => ['required', 'integer', 'min:1', 'max:99'],
            'status' => ['required', 'in:studying,graduated,inactive'],
            'advisor_ids' => ['nullable', 'array'],
            'advisor_ids.*' => ['exists:teachers,id'],
            'primary_advisor_id' => ['nullable', 'exists:teachers,id'],
            'is_active' => ['boolean'],
            'description' => ['nullable', 'string'],
        ]);

        $advisorIds = $validated['advisor_ids'] ?? [];
        $primaryAdvisorId = $validated['primary_advisor_id'] ?? null;

        unset($validated['advisor_ids'], $validated['primary_advisor_id']);

        $validated['is_active'] = $request->boolean('is_active');

        $group->update($validated);

        $this->syncAdvisors($group, $advisorIds, $primaryAdvisorId);

        return redirect()
            ->route('admin.groups.index')
            ->with('success', 'แก้ไขกลุ่มเรียนเรียบร้อยแล้ว');
    }

    public function destroy(StudentGroup $group)
    {
        $group->advisors()->detach();
        $group->delete();

        return redirect()
            ->route('admin.groups.index')
            ->with('success', 'ลบกลุ่มเรียนเรียบร้อยแล้ว');
    }

    private function syncAdvisors(StudentGroup $group, array $advisorIds, $primaryAdvisorId = null): void
    {
        $syncData = [];

        foreach ($advisorIds as $advisorId) {
            $syncData[$advisorId] = [
                'is_primary' => (string) $advisorId === (string) $primaryAdvisorId,
            ];
        }

        $group->advisors()->sync($syncData);
    }
}
