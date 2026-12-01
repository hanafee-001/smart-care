<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\EducationLevel;
use App\Models\Subject;
use App\Support\SubjectCode;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class SubjectController extends Controller
{
    public function __construct()
    {
        $this->middleware('role:programmer|admin');
        $this->middleware('permission:subjects.view')->only(['index']);
        $this->middleware('permission:subjects.create')->only(['store']);
        $this->middleware('permission:subjects.edit')->only(['update']);
        $this->middleware('permission:subjects.delete')->only(['destroy']);
    }

    public function index(Request $request)
    {
        $subjects = Subject::with(['department', 'educationLevel'])
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('subject_code', 'like', "%{$search}%")
                        ->orWhere('name_th', 'like', "%{$search}%")
                        ->orWhere('short_name_th', 'like', "%{$search}%")
                        ->orWhere('name_en', 'like', "%{$search}%");
                });
            })
            ->when(
                $request->department_id,
                fn($query, $departmentId) =>
                $query->where('department_id', $departmentId)
            )
            ->when(
                $request->education_level_id,
                fn($query, $educationLevelId) =>
                $query->where('education_level_id', $educationLevelId)
            )
            ->when(
                $request->vocational_category_code,
                fn($query, $categoryCode) =>
                $query->whereRaw(
                    'SUBSTRING(subject_code, 2, 2) = ?',
                    [$categoryCode]
                )
            )
            ->when(
                $request->subject_type,
                fn($query, $subjectType) =>
                $query->where('subject_type', $subjectType)
            )
            ->orderBy('subject_code')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Subjects/Index', [
            'subjects' => $subjects,
            'departments' => Department::where('is_active', true)
                ->orderBy('name_th')
                ->get(),
            'educationLevels' => EducationLevel::where('is_active', true)
                ->orderBy('sort_order')
                ->get(),
            'vocationalCategories' => $this->optionItems(
                config('smartcare.subjects.vocational_categories', [])
            ),
            'curriculumSections' => $this->optionItems(
                config('smartcare.subjects.curriculum_sections', [])
            ),
            'filters' => $request->only([
                'search',
                'department_id',
                'education_level_id',
                'vocational_category_code',
                'subject_type',
            ]),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validatedData($request);

        Subject::create($data);

        return redirect()
            ->route('admin.subjects.index')
            ->with('success', 'เพิ่มรายวิชาเรียบร้อยแล้ว');
    }

    public function update(Request $request, Subject $subject)
    {
        $data = $this->validatedData($request, $subject);

        $subject->update($data);

        return redirect()
            ->route('admin.subjects.index')
            ->with('success', 'แก้ไขรายวิชาเรียบร้อยแล้ว');
    }

    public function destroy(Subject $subject)
    {
        $subject->delete();

        return redirect()
            ->route('admin.subjects.index')
            ->with('success', 'ลบรายวิชาเรียบร้อยแล้ว');
    }

    private function validatedData(
        Request $request,
        ?Subject $subject = null
    ): array {
        $request->merge([
            'subject_code' => SubjectCode::normalize(
                $request->input('subject_code')
            ),
        ]);

        $data = $request->validate([
            'department_id' => [
                'nullable',
                'exists:departments,id',
            ],

            'subject_code' => [
                'required',
                'string',
                'max:50',
                'regex:/^\d{5}-\d{4}$/',
                Rule::unique('subjects', 'subject_code')
                    ->ignore($subject?->id),
            ],

            'name_th' => ['required', 'string', 'max:255'],
            'short_name_th' => ['nullable', 'string', 'max:100'],
            'name_en' => ['nullable', 'string', 'max:255'],
            'short_name_en' => ['nullable', 'string', 'max:100'],

            'theory_hours' => ['nullable', 'integer', 'min:0'],
            'practice_hours' => ['nullable', 'integer', 'min:0'],
            'credit' => ['nullable', 'integer', 'min:0'],

            'status' => [
                'required',
                Rule::in(['active', 'inactive', 'archived']),
            ],
            'description' => ['nullable', 'string'],
        ], [
            'subject_code.regex' =>
                'รหัสวิชาต้องอยู่ในรูปแบบ 00000-0000',
        ]);

        $analysis = SubjectCode::parse($data['subject_code']);

        if (! $analysis['curriculum_section']) {
            throw ValidationException::withMessages([
                'subject_code' =>
                    'ไม่สามารถวิเคราะห์หมวดวิชาจากรหัสนี้ได้',
            ]);
        }

        $supportedCategories = config(
            'smartcare.subjects.vocational_categories',
            []
        );

        if (
            ! array_key_exists(
                $analysis['vocational_category_code'],
                $supportedCategories
            )
        ) {
            throw ValidationException::withMessages([
                'subject_code' =>
                    'รหัสประเภทวิชายังไม่ได้กำหนดในระบบ',
            ]);
        }

        $data['theory_hours'] = $data['theory_hours'] ?? 0;
        $data['practice_hours'] = $data['practice_hours'] ?? 0;
        $data['credit'] = $data['credit'] ?? 0;

        $data['education_level_id'] =
            $this->resolveEducationLevelId($analysis);

        $data['subject_type'] = $analysis['curriculum_section'];
        $data['is_general'] = $analysis['is_shared_subject'];

        /*
         * ระยะเปิดใช้งานแรก ให้รายวิชาทุกวิชาค้นหาและเลือกได้
         * จากทุกแผนกก่อน โดยหน้าเลือกตารางสอนยังจัดวิชาของ
         * แผนกเดียวกับครูขึ้นก่อน แต่ไม่ตัดวิชาอื่นออก
         */
        $data['allow_cross_department'] = true;

        $data['department_id'] = $this->resolveDepartmentId(
            $analysis,
            isset($data['department_id'])
                ? (int) $data['department_id']
                : null,
            $subject
        );

        return $data;
    }

    private function resolveEducationLevelId(array $analysis): int
    {
        $configuredId = (int) ($analysis['education_level_id'] ?? 0);

        if (
            $configuredId > 0
            && EducationLevel::whereKey($configuredId)->exists()
        ) {
            return $configuredId;
        }

        $label = $analysis['education_level_label'];

        if (! $label) {
            throw ValidationException::withMessages([
                'subject_code' =>
                    'รหัสวิชาต้องขึ้นต้นด้วย 2 (ปวช.) หรือ 3 (ปวส.)',
            ]);
        }

        $educationLevelId = EducationLevel::query()
            ->where('short_name_th', $label)
            ->orWhere('short_name_th', rtrim((string) $label, '.'))
            ->value('id');

        if ($educationLevelId) {
            return (int) $educationLevelId;
        }

        throw ValidationException::withMessages([
            'subject_code' =>
                'ไม่พบระดับการศึกษาที่ตรงกับรหัสวิชา',
        ]);
    }

    private function resolveDepartmentId(
        array $analysis,
        ?int $requestedDepartmentId,
        ?Subject $subject = null
    ): int {
        if (
            $requestedDepartmentId
            && Department::whereKey($requestedDepartmentId)->exists()
        ) {
            return $requestedDepartmentId;
        }

        $suggestedCode = $analysis['suggested_department_code'];

        $departmentId = Department::query()
            ->where('code', $suggestedCode)
            ->value('id');

        if ($departmentId) {
            return (int) $departmentId;
        }

        if (
            $subject?->department_id
            && Department::whereKey($subject->department_id)->exists()
        ) {
            return (int) $subject->department_id;
        }

        $fallbackCode = config(
            'smartcare.subjects.fallback_department_code',
            '100'
        );

        $fallbackDepartmentId = Department::query()
            ->where('code', $fallbackCode)
            ->value('id');

        if ($fallbackDepartmentId) {
            return (int) $fallbackDepartmentId;
        }

        throw ValidationException::withMessages([
            'department_id' =>
                'ไม่พบแผนกผู้ดูแลข้อมูลสำหรับรายวิชานี้',
        ]);
    }

    private function optionItems(array $items): array
    {
        return collect($items)
            ->map(fn($label, $value) => [
                'value' => $value,
                'label' => $label,
            ])
            ->values()
            ->all();
    }
}
