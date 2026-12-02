<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\Teacher;
use App\Models\TeacherPosition;
use App\Models\TeacherRank;
use App\Models\User;
use App\Support\AccountAuthorization;
use App\Services\Teachers\TeacherPositionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class TeacherController extends Controller
{
    public function __construct()
    {
        $this->middleware('role:programmer|admin');
        $this->middleware('permission:teachers.view')->only(['index']);
        $this->middleware('permission:teachers.create')->only(['store']);
        $this->middleware('permission:teachers.edit')->only(['update']);
        $this->middleware('permission:teachers.delete')->only(['destroy']);
    }

    public function index(Request $request)
    {
        $search = $request->input('search');

        $teachers = Teacher::query()
            ->with(['department', 'user', 'teacherPosition', 'teacherRank'])
            ->when($search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('citizen_id', 'like', "%{$search}%")
                        ->orWhere('prefix', 'like', "%{$search}%")
                        ->orWhere('first_name', 'like', "%{$search}%")
                        ->orWhere('last_name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('position', 'like', "%{$search}%")
                        ->orWhereHas('user', function ($userQuery) use ($search) {
                            $userQuery->where('email', 'like', "%{$search}%")
                                ->orWhere('username', 'like', "%{$search}%");
                        })
                        ->orWhereHas('department', function ($departmentQuery) use ($search) {
                            $departmentQuery->where('name_th', 'like', "%{$search}%")
                                ->orWhere('short_name_th', 'like', "%{$search}%")
                                ->orWhere('name_en', 'like', "%{$search}%")
                                ->orWhere('short_name_en', 'like', "%{$search}%");
                        });
                });
            })
            ->orderBy('first_name')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Teachers/Index', [
            'teachers' => $teachers,
            'departments' => Department::where('is_active', true)
                ->orderBy('name_th')
                ->get(),
            'teacherPositions' => TeacherPosition::where('is_active', true)
                ->orderBy('sort_order')
                ->get(),
            'teacherRanks' => TeacherRank::where('is_active', true)
                ->orderBy('sort_order')
                ->get(),
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function store(
        Request $request,
        TeacherPositionService $positionService
    )
    {
        $validated = $this->validatedData($request);
        AccountAuthorization::linked($request->user(), null, $validated, 'teacher');
        $positionData = $positionService->resolveForSave(
            (int) $validated['teacher_position_id'],
            isset($validated['teacher_rank_id'])
                ? (int) $validated['teacher_rank_id']
                : null
        );

        DB::transaction(function () use ($validated, $positionData) {
            $userId = null;

            if (!empty($validated['create_user'])) {
                $user = User::create([
                    'name' => $this->makeUserName($validated),
                    'username' => $validated['user_username'] ?? null,
                    'email' => $validated['user_email'] ?? null,
                    'password' => Hash::make($validated['user_password']),
                ]);

                $user->assignRole('teacher');
                $userId = $user->id;
            }

            Teacher::create([
                'user_id' => $userId,
                'citizen_id' => $validated['citizen_id'] ?? null,
                'prefix' => $validated['prefix'] ?? null,
                'first_name' => $validated['first_name'],
                'last_name' => $validated['last_name'],
                'phone' => $validated['phone'] ?? null,
                'email' => $validated['email'] ?? null,
                'department_id' => $validated['department_id'] ?? null,
                'teacher_position_id' => $positionData['teacher_position_id'],
                'teacher_rank_id' => $positionData['teacher_rank_id'],
                'position' => $positionData['position'],
                'is_active' => $validated['is_active'] ?? true,
            ]);
        });

        return redirect()
            ->route('admin.teachers.index')
            ->with('success', 'เพิ่มข้อมูลครูเรียบร้อยแล้ว');
    }

    public function update(
        Request $request,
        Teacher $teacher,
        TeacherPositionService $positionService
    )
    {
        $teacher->load('user');

        $validated = $this->validatedData($request, $teacher);
        AccountAuthorization::linked($request->user(), $teacher->user, $validated, 'teacher');
        $positionData = $positionService->resolveForSave(
            (int) $validated['teacher_position_id'],
            isset($validated['teacher_rank_id'])
                ? (int) $validated['teacher_rank_id']
                : null
        );

        DB::transaction(function () use ($validated, $teacher, $positionData) {
            $userId = $teacher->user_id;

            if (!empty($validated['delete_user']) && $teacher->user) {
                $user = $teacher->user;

                $teacher->forceFill(['user_id' => null])->save();
                $user->delete();

                $userId = null;
            }

            if (empty($validated['delete_user']) && !empty($validated['create_user']) && !$teacher->user_id) {
                $user = User::create([
                    'name' => $this->makeUserName($validated),
                    'username' => $validated['user_username'] ?? null,
                    'email' => $validated['user_email'] ?? null,
                    'password' => Hash::make($validated['user_password']),
                ]);

                $user->assignRole('teacher');
                $userId = $user->id;
            }

            if (empty($validated['delete_user']) && !empty($validated['update_user']) && $teacher->user) {
                $userData = [
                    'name' => $this->makeUserName($validated),
                    'username' => $validated['user_username'] ?? null,
                    'email' => $validated['user_email'] ?? null,
                ];

                if (!empty($validated['user_password'])) {
                    $userData['password'] = Hash::make($validated['user_password']);
                }

                $teacher->user->update($userData);
            }

            $teacher->update([
                'user_id' => $userId,
                'citizen_id' => $validated['citizen_id'] ?? null,
                'prefix' => $validated['prefix'] ?? null,
                'first_name' => $validated['first_name'],
                'last_name' => $validated['last_name'],
                'phone' => $validated['phone'] ?? null,
                'email' => $validated['email'] ?? null,
                'department_id' => $validated['department_id'] ?? null,
                'teacher_position_id' => $positionData['teacher_position_id'],
                'teacher_rank_id' => $positionData['teacher_rank_id'],
                'position' => $positionData['position'],
                'is_active' => $validated['is_active'] ?? true,
            ]);
        });

        return redirect()
            ->route('admin.teachers.index')
            ->with('success', 'แก้ไขข้อมูลครูเรียบร้อยแล้ว');
    }

    public function destroy(Request $request, Teacher $teacher)
    {
        if ($teacher->user) {
            AccountAuthorization::delete($request->user(), $teacher->user);
        }
        DB::transaction(function () use ($teacher) {
            $user = $teacher->user;
            $teacher->delete();

            if ($user) {
                $user->delete();
            }
        });

        return redirect()
            ->route('admin.teachers.index')
            ->with('success', 'ลบข้อมูลครูเรียบร้อยแล้ว');
    }

    private function validatedData(Request $request, ?Teacher $teacher = null): array
    {
        $userId = $teacher?->user_id;

        $validator = Validator::make($request->all(), [
            'citizen_id' => [
                'nullable',
                'digits:13',
                Rule::unique('teachers', 'citizen_id')->ignore($teacher?->id),
            ],
            'prefix' => ['nullable', 'string', 'max:50'],
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:100'],
            'department_id' => ['nullable', 'exists:departments,id'],
            'teacher_position_id' => ['required', 'integer'],
            'teacher_rank_id' => ['nullable', 'integer'],
            'is_active' => ['boolean'],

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
                Rule::requiredIf(fn () => $request->boolean('create_user')),
                'nullable',
                'string',
                'min:6',
            ],
        ]);

        $validator->after(function ($validator) use ($request) {
            $isManagingUser = $request->boolean('create_user') || $request->boolean('update_user');

            if ($isManagingUser && !$request->filled('user_username') && !$request->filled('user_email')) {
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
