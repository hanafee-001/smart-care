<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Models\Guardian;
use App\Models\NamePrefix;
use App\Models\Student;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class TeacherStudentGuardianController extends Controller
{
    public function index(Request $request, Student $student)
    {
        $this->authorizeAdvisorStudent($request, $student);

        $student->load([
            'guardians.namePrefix:id,name_th,short_name_th',
            'guardians.user:id,name,username,email',
        ]);

        $namePrefixes = NamePrefix::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'name_th', 'short_name_th']);

        return response()->json([
            'student' => [
                'id' => $student->id,
                'student_code' => $student->student_code,
                'full_name' => $student->full_name,
            ],
            'guardians' => $student->guardians
                ->map(fn (Guardian $guardian) => $this->formatGuardian($guardian, true))
                ->values(),
            'name_prefixes' => $namePrefixes,
        ]);
    }

    public function search(Request $request)
    {
        $teacher = $request->user()->teacher;

        abort_unless($teacher, 403);

        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:255'],
        ]);

        $keyword = trim((string) ($validated['q'] ?? ''));

        if (mb_strlen($keyword) < 2) {
            return response()->json([
                'guardians' => [],
                'message' => 'กรุณากรอกคำค้นหาอย่างน้อย 2 ตัวอักษร',
            ]);
        }

        $guardians = Guardian::query()
            ->with([
                'namePrefix:id,name_th,short_name_th',
                'user:id,name,username,email',
            ])
            ->where('is_active', true)
            ->where(function ($query) use ($keyword) {
                $query->where('citizen_id', 'like', "%{$keyword}%")
                    ->orWhere('first_name', 'like', "%{$keyword}%")
                    ->orWhere('last_name', 'like', "%{$keyword}%")
                    ->orWhere('phone', 'like', "%{$keyword}%")
                    ->orWhere('email', 'like', "%{$keyword}%");
            })
            ->orderBy('first_name')
            ->orderBy('last_name')
            ->limit(10)
            ->get();

        return response()->json([
            'guardians' => $guardians
                ->map(fn (Guardian $guardian) => $this->formatGuardian($guardian))
                ->values(),
        ]);
    }

    public function attach(Request $request, Student $student)
    {
        $this->authorizeAdvisorStudent($request, $student);

        $validated = $this->validateRelation($request, [
            'guardian_id' => ['required', 'exists:guardians,id'],
        ]);

        DB::transaction(function () use ($student, $validated) {
            $this->clearPrimaryIfNeeded($student, (bool) ($validated['is_primary'] ?? false));

            $student->guardians()->syncWithoutDetaching([
                $validated['guardian_id'] => [
                    'relationship' => $validated['relationship'] ?? null,
                    'is_primary' => (bool) ($validated['is_primary'] ?? false),
                    'can_receive_notification' => (bool) ($validated['can_receive_notification'] ?? true),
                ],
            ]);

            // syncWithoutDetaching จะไม่ update pivot เดิมถ้าผูกไว้แล้ว จึง update ซ้ำให้แน่ใจ
            $student->guardians()->updateExistingPivot($validated['guardian_id'], [
                'relationship' => $validated['relationship'] ?? null,
                'is_primary' => (bool) ($validated['is_primary'] ?? false),
                'can_receive_notification' => (bool) ($validated['can_receive_notification'] ?? true),
            ]);
        });

        return response()->json([
            'message' => 'ผูกข้อมูลผู้ปกครองกับผู้เรียนเรียบร้อยแล้ว',
        ]);
    }

    public function store(Request $request, Student $student)
    {
        $this->authorizeAdvisorStudent($request, $student);

        if ($request->boolean('create_user')) {
            abort_unless(
                $request->user()->can('advisor-students.guardians.account.manage'),
                403
            );
        }

        $validated = $this->validateGuardian($request);

        DB::transaction(function () use ($student, $validated) {
            $relation = [
                'relationship' => $validated['relationship'] ?? null,
                'is_primary' => (bool) ($validated['is_primary'] ?? false),
                'can_receive_notification' => (bool) ($validated['can_receive_notification'] ?? true),
            ];

            $account = [
                'create_user' => (bool) ($validated['create_user'] ?? false),
                'user_username' => $validated['user_username'] ?? null,
                'user_email' => $validated['user_email'] ?? null,
                'user_password' => $validated['user_password'] ?? null,
            ];

            unset(
                $validated['relationship'],
                $validated['is_primary'],
                $validated['can_receive_notification'],
                $validated['create_user'],
                $validated['user_username'],
                $validated['user_email'],
                $validated['user_password'],
                $validated['user_password_confirmation']
            );

            $guardian = Guardian::create(array_merge($validated, [
                'is_active' => true,
            ]));

            if ($account['create_user']) {
                $user = $this->createUserForGuardian($guardian, $account);
                $guardian->forceFill(['user_id' => $user->id])->save();
            }

            $this->clearPrimaryIfNeeded($student, $relation['is_primary']);

            $student->guardians()->attach($guardian->id, $relation);
        });

        return response()->json([
            'message' => 'เพิ่มข้อมูลผู้ปกครองและผูกกับผู้เรียนเรียบร้อยแล้ว',
        ], 201);
    }

    public function storeAccount(Request $request, Student $student, Guardian $guardian)
    {
        $this->authorizeAdvisorStudent($request, $student);
        $this->authorizeStudentGuardianRelation($student, $guardian);

        abort_if($guardian->user_id, 422, 'ผู้ปกครองคนนี้มีบัญชีเข้าใช้งานอยู่แล้ว');

        $validated = $this->validateAccount($request);

        DB::transaction(function () use ($guardian, $validated) {
            $user = $this->createUserForGuardian($guardian, [
                'user_username' => $validated['user_username'] ?? null,
                'user_email' => $validated['user_email'] ?? null,
                'user_password' => $validated['user_password'],
            ]);

            $guardian->forceFill(['user_id' => $user->id])->save();
        });

        return response()->json([
            'message' => 'สร้างบัญชีเข้าใช้งานให้ผู้ปกครองเรียบร้อยแล้ว',
        ], 201);
    }

    public function updateRelation(Request $request, Student $student, Guardian $guardian)
    {
        $this->authorizeAdvisorStudent($request, $student);
        $this->authorizeStudentGuardianRelation($student, $guardian);

        $validated = $this->validateRelation($request);

        DB::transaction(function () use ($student, $guardian, $validated) {
            $this->clearPrimaryIfNeeded($student, (bool) ($validated['is_primary'] ?? false), $guardian->id);

            $student->guardians()->updateExistingPivot($guardian->id, [
                'relationship' => $validated['relationship'] ?? null,
                'is_primary' => (bool) ($validated['is_primary'] ?? false),
                'can_receive_notification' => (bool) ($validated['can_receive_notification'] ?? true),
            ]);
        });

        return response()->json([
            'message' => 'อัปเดตความสัมพันธ์ผู้ปกครองเรียบร้อยแล้ว',
        ]);
    }

    public function detach(Request $request, Student $student, Guardian $guardian)
    {
        $this->authorizeAdvisorStudent($request, $student);
        $this->authorizeStudentGuardianRelation($student, $guardian);

        $student->guardians()->detach($guardian->id);

        return response()->json([
            'message' => 'นำผู้ปกครองออกจากผู้เรียนคนนี้เรียบร้อยแล้ว',
        ]);
    }

    private function validateGuardian(Request $request): array
    {
        $validator = Validator::make($request->all(), array_merge([
            'citizen_id' => [
                'nullable',
                'digits:13',
                Rule::unique('guardians', 'citizen_id'),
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

            'relationship' => ['nullable', 'string', 'max:50'],
            'is_primary' => ['boolean'],
            'can_receive_notification' => ['boolean'],

            'create_user' => ['boolean'],
        ], $this->accountRules(false)));

        $this->addAccountValidatorAfterHook($validator, $request->boolean('create_user'));

        return $validator->validate();
    }

    private function validateAccount(Request $request): array
    {
        $validator = Validator::make($request->all(), $this->accountRules(true));

        $this->addAccountValidatorAfterHook($validator, true);

        return $validator->validate();
    }

    private function accountRules(bool $passwordRequired): array
    {
        return [
            'user_username' => [
                'nullable',
                'string',
                'max:50',
                'regex:/^[A-Za-z0-9._-]+$/',
                Rule::unique('users', 'username'),
            ],
            'user_email' => [
                'nullable',
                'email',
                'max:255',
                Rule::unique('users', 'email'),
            ],
            'user_password' => [
                $passwordRequired ? 'required' : 'nullable',
                'string',
                'min:6',
            ],
            'user_password_confirmation' => [
                'nullable',
                'same:user_password',
            ],
        ];
    }

    private function addAccountValidatorAfterHook($validator, bool $isCreatingAccount): void
    {
        $validator->after(function ($validator) use ($isCreatingAccount) {
            if (!$isCreatingAccount) {
                return;
            }

            $data = $validator->getData();

            if (empty($data['user_username']) && empty($data['user_email'])) {
                $validator->errors()->add(
                    'user_username',
                    'กรุณากรอกชื่อผู้ใช้งานหรืออีเมลสำหรับเข้าสู่ระบบอย่างน้อย 1 อย่าง'
                );
            }

            if (empty($data['user_password'])) {
                $validator->errors()->add(
                    'user_password',
                    'กรุณากำหนดรหัสผ่านเริ่มต้นให้ผู้ปกครอง'
                );
            }
        });
    }

    private function validateRelation(Request $request, array $extraRules = []): array
    {
        return $request->validate(array_merge($extraRules, [
            'relationship' => ['nullable', 'string', 'max:50'],
            'is_primary' => ['boolean'],
            'can_receive_notification' => ['boolean'],
        ]));
    }

    private function createUserForGuardian(Guardian $guardian, array $account): User
    {
        $user = User::create([
            'name' => $guardian->full_name,
            'username' => $account['user_username'] ?? null,
            'email' => $account['user_email'] ?? null,
            'password' => Hash::make($account['user_password']),
        ]);

        $user->assignRole('guardian');

        return $user;
    }

    private function authorizeAdvisorStudent(Request $request, Student $student): void
    {
        $teacher = $request->user()->teacher;

        abort_unless($teacher, 403);

        $canAccess = $teacher->advisingGroups()
            ->where('student_groups.id', (int) $student->student_group_id)
            ->exists();

        abort_unless($canAccess, 403);
    }

    private function authorizeStudentGuardianRelation(Student $student, Guardian $guardian): void
    {
        $exists = $student->guardians()
            ->where('guardians.id', $guardian->id)
            ->exists();

        abort_unless($exists, 404);
    }

    private function clearPrimaryIfNeeded(Student $student, bool $isPrimary, ?int $exceptGuardianId = null): void
    {
        if (!$isPrimary) {
            return;
        }

        $query = DB::table('guardian_student')
            ->where('student_id', $student->id);

        if ($exceptGuardianId) {
            $query->where('guardian_id', '!=', $exceptGuardianId);
        }

        $query->update(['is_primary' => false]);
    }

    private function formatGuardian(Guardian $guardian, bool $withPivot = false): array
    {
        $data = [
            'id' => $guardian->id,
            'citizen_id_masked' => $this->maskCitizenId($guardian->citizen_id),
            'name_prefix_id' => $guardian->name_prefix_id,
            'custom_prefix' => $guardian->custom_prefix,
            'prefix_display' => $guardian->prefix_display,
            'first_name' => $guardian->first_name,
            'last_name' => $guardian->last_name,
            'full_name' => $guardian->full_name,
            'phone' => $guardian->phone,
            'email' => $guardian->email,
            'line_id' => $guardian->line_id,
            'occupation' => $guardian->occupation,
            'address' => $guardian->address,
            'is_active' => (bool) $guardian->is_active,
            'has_user' => (bool) $guardian->user_id,
            'user' => $guardian->user ? [
                'id' => $guardian->user->id,
                'username' => $guardian->user->username,
                'email' => $guardian->user->email,
            ] : null,
        ];

        if ($withPivot) {
            $data['pivot'] = [
                'relationship' => $guardian->pivot?->relationship,
                'is_primary' => (bool) $guardian->pivot?->is_primary,
                'can_receive_notification' => (bool) $guardian->pivot?->can_receive_notification,
            ];
        }

        return $data;
    }

    private function maskCitizenId(?string $citizenId): ?string
    {
        if (!$citizenId) {
            return null;
        }

        $digits = preg_replace('/\D/', '', $citizenId);

        if (strlen($digits) !== 13) {
            return $citizenId;
        }

        return substr($digits, 0, 1)
            . '-'
            . substr($digits, 1, 4)
            . '-*****-'
            . substr($digits, 10, 2)
            . '-'
            . substr($digits, 12, 1);
    }
}
