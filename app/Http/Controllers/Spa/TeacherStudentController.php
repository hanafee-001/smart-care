<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Models\Student;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Intervention\Image\Drivers\Gd\Driver;
use Intervention\Image\Encoders\JpegEncoder;
use Intervention\Image\ImageManager;
use Illuminate\Support\Str;

class TeacherStudentController extends Controller
{
    public function groups(Request $request)
    {
        $teacher = $request->user()->teacher;

        abort_unless($teacher, 403);

        $groups = $teacher->advisingGroups()
            ->with([
                'department:id,name_th,short_name_th',
                'program:id,name_th,short_name_th',
                'educationLevel:id,name_th,short_name_th',
                'entryAcademicYear:id,name_th',
            ])
            ->where('student_groups.is_active', true)
            ->orderBy('student_groups.id')
            ->get();

        return response()->json([
            'groups' => $groups,
        ]);
    }

    public function index(Request $request)
    {
        $teacher = $request->user()->teacher;

        abort_unless($teacher, 403);

        $validated = $request->validate([
            'student_group_id' => ['required', 'exists:student_groups,id'],
            'search' => ['nullable', 'string', 'max:255'],
        ]);

        $studentGroupId = (int) $validated['student_group_id'];

        $this->authorizeAdvisorGroup($teacher, $studentGroupId);

        $students = Student::query()
            ->with([
                'studentGroup:id,group_code,department_id,education_level_id,program_id,entry_academic_year_id,room,status,is_active',
                'studentGroup.department:id,name_th,short_name_th',
                'studentGroup.program:id,name_th,short_name_th',
                'studentGroup.educationLevel:id,name_th,short_name_th',
                'studentGroup.entryAcademicYear:id,name_th',
            ])
            ->where('student_group_id', $studentGroupId)
            ->when($validated['search'] ?? null, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('student_code', 'like', "%{$search}%")
                        ->orWhere('citizen_id', 'like', "%{$search}%")
                        ->orWhere('first_name', 'like', "%{$search}%")
                        ->orWhere('last_name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->orderBy('student_code')
            ->get();

        return response()->json([
            'students' => $students,
        ]);
    }

    public function show(Request $request, Student $student)
    {
        $teacher = $request->user()->teacher;

        abort_unless($teacher, 403);

        $this->authorizeAdvisorGroup($teacher, (int) $student->student_group_id);

        $student->load([
            'studentGroup.department',
            'studentGroup.program',
            'studentGroup.educationLevel',
            'studentGroup.entryAcademicYear',
        ]);

        return response()->json([
            'student' => $student,
        ]);
    }

    public function store(Request $request)
    {
        $teacher = $request->user()->teacher;

        abort_unless($teacher, 403);

        $validated = $this->validateStudent($request);

        $this->authorizeAdvisorGroup($teacher, (int) $validated['student_group_id']);

        $validated['status'] = $validated['status'] ?? 'studying';
        $validated['is_active'] = $request->boolean('is_active', true);

        if ($request->hasFile('photo')) {
            $validated['photo'] = $this->storeStudentPhoto($request);
        }

        $student = Student::create($validated);

        $student->load([
            'studentGroup.department',
            'studentGroup.program',
            'studentGroup.educationLevel',
            'studentGroup.entryAcademicYear',
        ]);

        return response()->json([
            'message' => 'เพิ่มข้อมูลนักเรียนเรียบร้อยแล้ว',
            'student' => $student,
        ], 201);
    }

    public function update(Request $request, Student $student)
    {
        $teacher = $request->user()->teacher;

        abort_unless($teacher, 403);

        $this->authorizeAdvisorGroup($teacher, (int) $student->student_group_id);

        $validated = $this->validateStudent($request, $student->id);

        $this->authorizeAdvisorGroup($teacher, (int) $validated['student_group_id']);

        $validated['is_active'] = $request->boolean('is_active', true);

        if ($request->hasFile('photo')) {
            if ($student->photo) {
                Storage::disk('public')->delete($student->photo);
            }

            $validated['photo'] = $this->storeStudentPhoto($request);
        }

        $student->update($validated);

        $student->load([
            'studentGroup.department',
            'studentGroup.program',
            'studentGroup.educationLevel',
            'studentGroup.entryAcademicYear',
        ]);

        return response()->json([
            'message' => 'แก้ไขข้อมูลนักเรียนเรียบร้อยแล้ว',
            'student' => $student,
        ]);
    }

    private function validateStudent(Request $request, ?int $studentId = null): array
    {
        return $request->validate([
            'student_group_id' => ['required', 'exists:student_groups,id'],

            'student_code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('students', 'student_code')->ignore($studentId),
            ],

            'citizen_id' => [
                'nullable',
                'string',
                'size:13',
                Rule::unique('students', 'citizen_id')->ignore($studentId),
            ],

            'prefix' => ['required', 'string', 'max:50'],
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],

            'gender' => ['nullable', Rule::in(['male', 'female', 'other'])],
            'birth_date' => ['nullable', 'date'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'address' => ['nullable', 'string'],

            'photo' => [
                'nullable',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:2048',
            ],

            'status' => [
                'nullable',
                Rule::in(['studying', 'graduated', 'resigned', 'inactive']),
            ],

            'is_active' => ['nullable', 'boolean'],
            'description' => ['nullable', 'string'],
        ]);
    }

    private function storeStudentPhoto(Request $request): string
    {
        $manager = new ImageManager(new Driver());

        $image = $manager->decode(
            $request->file('photo')->getRealPath()
        );

        $image->cover(400, 400);

        $filename = Str::uuid() . '.jpg';

        $path = 'students/photos/' . $filename;

        Storage::disk('public')->put(
            $path,
            $image->encode(
                new JpegEncoder(quality: 85)
            )->toString()
        );

        return $path;
    }

    private function authorizeAdvisorGroup($teacher, int $studentGroupId): void
    {
        $canAccess = $teacher->advisingGroups()
            ->where('student_groups.id', $studentGroupId)
            ->exists();

        abort_unless($canAccess, 403);
    }
}
