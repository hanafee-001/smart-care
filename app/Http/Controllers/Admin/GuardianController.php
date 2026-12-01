<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Guardian;
use App\Models\NamePrefix;
use App\Models\Student;
use App\Models\User;
use App\Support\AccountAuthorization;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class GuardianController extends Controller
{
    public function __construct()
    {
        $this->middleware('role:programmer|admin');
        $this->middleware('permission:guardians.view')->only(['index']);
        $this->middleware('permission:guardians.create')->only(['store']);
        $this->middleware('permission:guardians.edit')->only(['update']);
        $this->middleware('permission:guardians.delete')->only(['destroy']);
    }

    public function index(Request $request)
    {
        $search = $request->input('search');
        $programFilter = $request->input('program_filter');
        $studentId = $request->input('student_id');

        $guardians = Guardian::query()
            ->with([
                'students.studentGroup.program',
                'students.studentGroup.educationLevel',
                'namePrefix',
                'user',
            ])
            ->when($search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('first_name', 'like', "%{$search}%")
                        ->orWhere('last_name', 'like', "%{$search}%")
                        ->orWhere('citizen_id', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->when($programFilter, function ($query) use ($programFilter) {
                [$educationLevelId, $programId] = array_pad(
                    explode('|', $programFilter),
                    2,
                    null
                );

                $query->whereHas('students.studentGroup', function ($q) use (
                    $educationLevelId,
                    $programId
                ) {
                    if ($educationLevelId && $educationLevelId !== 'none') {
                        $q->where('education_level_id', $educationLevelId);
                    }

                    if ($programId && $programId !== 'none') {
                        $q->where('program_id', $programId);
                    }
                });
            })
            ->when($studentId, function ($query) use ($studentId) {
                $query->whereHas('students', function ($q) use ($studentId) {
                    $q->where('students.id', $studentId);
                });
            })
            ->orderBy('first_name')
            ->orderBy('last_name')
            ->paginate(10)
            ->withQueryString();

        $students = Student::query()
            ->with([
                'studentGroup.program',
                'studentGroup.educationLevel',
            ])
            ->where('is_active', true)
            ->orderBy('student_code')
            ->get();

        $namePrefixes = NamePrefix::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        return Inertia::render('Guardians/Index', [
            'guardians' => $guardians,
            'students' => $students,
            'namePrefixes' => $namePrefixes,
            'filters' => [
                'search' => $search,
                'program_filter' => $programFilter,
                'student_id' => $studentId,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validatedData($request);
        AccountAuthorization::linked($request->user(), null, $validated, 'guardian');

        DB::transaction(function () use ($validated) {
            $studentLinks = $validated['students'] ?? [];
            unset($validated['students']);

            $userId = null;

            if (!empty($validated['create_user'])) {
                $user = User::create([
                    'name' => $this->makeUserName($validated),
                    'username' => $validated['user_username'] ?? null,
                    'email' => $validated['user_email'] ?? null,
                    'password' => Hash::make($validated['user_password']),
                ]);

                $user->assignRole('guardian');
                $userId = $user->id;
            }

            unset(
                $validated['create_user'],
                $validated['update_user'],
                $validated['delete_user'],
                $validated['user_username'],
                $validated['user_email'],
                $validated['user_password']
            );

            $guardian = Guardian::create([
                ...$validated,
                'user_id' => $userId,
            ]);

            $guardian->students()->sync(
                $this->prepareStudentSyncData($studentLinks)
            );
        });

        return redirect()
            ->route('admin.guardians.index')
            ->with('success', 'เพิ่มข้อมูลผู้ปกครองเรียบร้อยแล้ว');
    }

    public function update(Request $request, Guardian $guardian)
    {
        $guardian->load('user');

        $validated = $this->validatedData($request, $guardian);
        AccountAuthorization::linked($request->user(), $guardian->user, $validated, 'guardian');

        DB::transaction(function () use ($validated, $guardian) {
            $studentLinks = $validated['students'] ?? [];
            unset($validated['students']);

            $userId = $guardian->user_id;

            if (!empty($validated['delete_user']) && $guardian->user) {
                $user = $guardian->user;

                $guardian->forceFill(['user_id' => null])->save();
                $user->delete();

                $userId = null;
            }

            if (
                empty($validated['delete_user']) &&
                !empty($validated['create_user']) &&
                !$guardian->user_id
            ) {
                $user = User::create([
                    'name' => $this->makeUserName($validated),
                    'username' => $validated['user_username'] ?? null,
                    'email' => $validated['user_email'] ?? null,
                    'password' => Hash::make($validated['user_password']),
                ]);

                $user->assignRole('guardian');
                $userId = $user->id;
            }

            if (
                empty($validated['delete_user']) &&
                !empty($validated['update_user']) &&
                $guardian->user
            ) {
                $userData = [
                    'name' => $this->makeUserName($validated),
                    'username' => $validated['user_username'] ?? null,
                    'email' => $validated['user_email'] ?? null,
                ];

                if (!empty($validated['user_password'])) {
                    $userData['password'] = Hash::make($validated['user_password']);
                }

                $guardian->user->update($userData);
            }

            unset(
                $validated['create_user'],
                $validated['update_user'],
                $validated['delete_user'],
                $validated['user_username'],
                $validated['user_email'],
                $validated['user_password']
            );

            $guardian->update([
                ...$validated,
                'user_id' => $userId,
            ]);

            $guardian->students()->sync(
                $this->prepareStudentSyncData($studentLinks)
            );
        });

        return redirect()
            ->route('admin.guardians.index')
            ->with('success', 'แก้ไขข้อมูลผู้ปกครองเรียบร้อยแล้ว');
    }

    public function destroy(Request $request, Guardian $guardian)
    {
        if ($guardian->user) {
            AccountAuthorization::delete($request->user(), $guardian->user);
        }
        DB::transaction(function () use ($guardian) {
            $user = $guardian->user;

            $guardian->delete();

            if ($user) {
                $user->delete();
            }
        });

        return redirect()
            ->route('admin.guardians.index')
            ->with('success', 'ลบข้อมูลผู้ปกครองเรียบร้อยแล้ว');
    }

    private function prepareStudentSyncData(array $students): array
    {
        $syncData = [];

        foreach ($students as $item) {
            if (empty($item['student_id'])) {
                continue;
            }

            $syncData[$item['student_id']] = [
                'relationship' => $item['relationship'] ?? null,
                'is_primary' => $item['is_primary'] ?? false,
                'can_receive_notification' => $item['can_receive_notification'] ?? true,
            ];
        }

        return $syncData;
    }

    private function validatedData(Request $request, ?Guardian $guardian = null): array
    {
        $userId = $guardian?->user_id;

        $validator = Validator::make($request->all(), [
            'citizen_id' => [
                'nullable',
                'digits:13',
                Rule::unique('guardians', 'citizen_id')->ignore($guardian?->id),
            ],
            'name_prefix_id' => ['nullable', 'exists:name_prefixes,id'],
            'custom_prefix' => ['nullable', 'string', 'max:100'],
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'line_id' => ['nullable', 'string', 'max:100'],
            'occupation' => ['nullable', 'string', 'max:150'],
            'address' => ['nullable', 'string'],
            'is_active' => ['boolean'],

            'students' => ['nullable', 'array'],
            'students.*.student_id' => ['required_with:students', 'exists:students,id'],
            'students.*.relationship' => ['nullable', 'string', 'max:50'],
            'students.*.is_primary' => ['boolean'],
            'students.*.can_receive_notification' => ['boolean'],

            'create_user' => ['boolean'],
            'update_user' => ['boolean'],
            'delete_user' => ['boolean'],

            'user_username' => [
                'nullable',
                'string',
                'max:50',
                'regex:/^[A-Za-z0-9._-]+$/',
                Rule::unique('users', 'username')->ignore($userId),
            ],

            'user_email' => [
                'nullable',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($userId),
            ],

            'user_password' => [
                Rule::requiredIf(fn() => $request->boolean('create_user')),
                'nullable',
                'string',
                'min:6',
            ],
        ]);

        $validator->after(function ($validator) use ($request) {
            $isManagingUser =
                $request->boolean('create_user') ||
                $request->boolean('update_user');

            if (
                $isManagingUser &&
                !$request->filled('user_username') &&
                !$request->filled('user_email')
            ) {
                $validator->errors()->add(
                    'user_username',
                    'กรุณากรอกชื่อผู้ใช้งานหรืออีเมลสำหรับเข้าสู่ระบบอย่างน้อย 1 อย่าง'
                );
            }
        });

        $validated = $validator->validate();

        if (!empty($validated['delete_user'])) {
            $validated['create_user'] = false;
            $validated['update_user'] = false;
        }

        return $validated;
    }

    private function makeUserName(array $data): string
    {
        return trim(($data['prefix'] ?? '') . ($data['first_name'] ?? '') . ' ' . ($data['last_name'] ?? ''));
    }
}
