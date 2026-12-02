<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AccountController extends Controller
{
    public function profile(Request $request)
    {
        $user = $request->user();

        $user->loadMissing([
            'roles.permissions',
            'teacher.department',
            'executive.division',
            'executive.position',
            'guardian.namePrefix',
            'guardian.students.studentGroup',
            'student.studentGroup',
        ]);

        $profileType = null;
        $profile = null;

        if ($user->teacher) {
            $profileType = 'teacher';

            $profile = [
                'id' => $user->teacher->id,
                'full_name' => $user->teacher->full_name,
                'citizen_id' => $user->teacher->citizen_id,
                'prefix' => $user->teacher->prefix,
                'first_name' => $user->teacher->first_name,
                'last_name' => $user->teacher->last_name,
                'phone' => $user->teacher->phone,
                'email' => $user->teacher->email,
                'position' => $user->teacher->position,
                'is_active' => $user->teacher->is_active,
                'department' => $user->teacher->department ? [
                    'id' => $user->teacher->department->id,
                    'code' => $user->teacher->department->code,
                    'name_th' => $user->teacher->department->name_th,
                    'short_name_th' => $user->teacher->department->short_name_th,
                ] : null,
            ];
        } elseif ($user->executive) {
            $profileType = 'executive';

            $profile = [
                'id' => $user->executive->id,
                'full_name' => $user->executive->full_name,
                'citizen_id' => $user->executive->citizen_id,
                'prefix' => $user->executive->prefix,
                'first_name' => $user->executive->first_name,
                'last_name' => $user->executive->last_name,
                'phone' => $user->executive->phone,
                'email' => $user->executive->email,
                'is_active' => $user->executive->is_active,
                'division' => $user->executive->division ? [
                    'id' => $user->executive->division->id,
                    'name_th' => $user->executive->division->name_th,
                ] : null,
                'position' => $user->executive->position ? [
                    'id' => $user->executive->position->id,
                    'name_th' => $user->executive->position->name_th,
                    'level' => $user->executive->position->level,
                ] : null,
            ];
        } elseif ($user->guardian) {
            $profileType = 'guardian';

            $profile = [
                'id' => $user->guardian->id,
                'full_name' => $user->guardian->full_name,
                'prefix_display' => $user->guardian->prefix_display,
                'citizen_id' => $user->guardian->citizen_id,
                'first_name' => $user->guardian->first_name,
                'last_name' => $user->guardian->last_name,
                'phone' => $user->guardian->phone,
                'email' => $user->guardian->email,
                'line_id' => $user->guardian->line_id,
                'occupation' => $user->guardian->occupation,
                'address' => $user->guardian->address,
                'is_active' => $user->guardian->is_active,
                'students' => $user->guardian->students->map(function ($student) {
                    return [
                        'id' => $student->id,
                        'student_code' => $student->student_code,
                        'full_name' => $student->full_name,
                        'status' => $student->status,
                        'status_label' => $student->status_label,
                        'relationship' => $student->pivot?->relationship,
                        'is_primary' => (bool) $student->pivot?->is_primary,
                        'student_group' => $student->studentGroup ? [
                            'id' => $student->studentGroup->id,
                            'name_th' => $student->studentGroup->name_th ?? null,
                            'short_name_th' => $student->studentGroup->short_name_th ?? null,
                        ] : null,
                    ];
                })->values(),
            ];
        } elseif ($user->student) {
            $profileType = 'student';

            $profile = [
                'id' => $user->student->id,
                'student_code' => $user->student->student_code,
                'citizen_id' => $user->student->citizen_id,
                'full_name' => $user->student->full_name,
                'prefix' => $user->student->prefix,
                'first_name' => $user->student->first_name,
                'last_name' => $user->student->last_name,
                'gender' => $user->student->gender,
                'gender_label' => $user->student->gender_label,
                'birth_date' => $user->student->birth_date?->toDateString(),
                'phone' => $user->student->phone,
                'email' => $user->student->email,
                'address' => $user->student->address,
                'photo_url' => $user->student->photo_url,
                'status' => $user->student->status,
                'status_label' => $user->student->status_label,
                'is_active' => $user->student->is_active,
                'student_group' => $user->student->studentGroup ? [
                    'id' => $user->student->studentGroup->id,
                    'name_th' => $user->student->studentGroup->name_th ?? null,
                    'short_name_th' => $user->student->studentGroup->short_name_th ?? null,
                ] : null,
            ];
        }

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
                'role_name' => $user->role_name,
                'role_name_th' => $user->role_name_th,
                'roles' => $user->roles->pluck('name')->values(),
                'roles_detail' => $user->roles->map(function ($role) {
                    return [
                        'name' => $role->name,
                        'display_name_th' => $role->display_name_th ?? $role->name,
                    ];
                })->values(),
                'permissions' => $user->getAllPermissions()->pluck('name')->values(),
            ],
            'profile_type' => $profileType,
            'profile' => $profile,
        ]);
    }

    public function updatePassword(Request $request)
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ], [
            'current_password.required' => 'กรุณากรอกรหัสผ่านเดิม',
            'password.required' => 'กรุณากรอกรหัสผ่านใหม่',
            'password.min' => 'รหัสผ่านใหม่ต้องมีอย่างน้อย :min ตัวอักษร',
            'password.confirmed' => 'ยืนยันรหัสผ่านใหม่ไม่ตรงกัน',
        ]);

        $user = $request->user();

        if (! Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['รหัสผ่านเดิมไม่ถูกต้อง'],
            ]);
        }

        $user->forceFill([
            'password' => Hash::make($validated['password']),
        ])->save();

        return response()->json([
            'message' => 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว',
        ]);
    }
}
