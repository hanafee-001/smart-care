<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        /*
         |--------------------------------------------------------------------------
         | รองรับทั้งของใหม่และของเดิม
         |--------------------------------------------------------------------------
         | ของใหม่: login = email หรือ username
         | ของเดิม: email = email
         */
        $validated = $request->validate([
            'login' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'string', 'max:255'],
            'password' => ['required', 'string'],
            'remember' => ['nullable', 'boolean'],
        ]);

        $login = trim($validated['login'] ?? $validated['email'] ?? '');

        if ($login === '') {
            throw ValidationException::withMessages([
                'login' => ['กรุณากรอกอีเมลหรือชื่อผู้ใช้งาน'],
            ]);
        }

        $remember = $request->boolean('remember');

        $loginField = filter_var($login, FILTER_VALIDATE_EMAIL) ? 'email' : 'username';

        if (!Auth::attempt([
            $loginField => $login,
            'password' => $validated['password'],
        ], $remember)) {
            throw ValidationException::withMessages([
                'login' => ['อีเมล / ชื่อผู้ใช้งาน หรือรหัสผ่านไม่ถูกต้อง'],
            ]);
        }

        $request->session()->regenerate();

        $user = $request->user()->load('roles.permissions');

        Log::info('LOGIN SUCCESS', [
            'user_id' => $user->id,
            'username' => $user->username,
            'email' => $user->email,
            'login_field' => $loginField,
            'session_id' => $request->session()->getId(),
        ]);

        $redirectTo = $user->hasAnyRole(['programmer', 'admin'])
            ? '/admin/dashboard'
            : '/dashboard';

        return response()->json([
            'message' => 'เข้าสู่ระบบสำเร็จ',
            'redirect_to' => $redirectTo,
            'user' => $this->authUserPayload($user),
        ]);

        // 'user' => [
        //     'id' => $user->id,
        //     'name' => $user->name,
        //     'username' => $user->username,
        //     'email' => $user->email,
        //     'role_name' => $user->role_name,
        //     'role_name_th' => $user->role_name_th,
        //     'roles' => $user->roles->pluck('name')->values(),
        //     'roles_detail' => $user->roles->map(function ($role) {
        //         return [
        //             'name' => $role->name,
        //             'display_name_th' => $role->display_name_th ?? $role->name,
        //         ];
        //     })->values(),
        //     'permissions' => $user->getAllPermissions()->pluck('name')->values(),
        // ],
    }

    public function me(Request $request)
    {
        $user = $request->user()->load('roles.permissions');

        return response()->json(
            $this->authUserPayload($request->user())
        );

        // return response()->json([
        //     'id' => $user->id,
        //     'name' => $user->name,
        //     'username' => $user->username,
        //     'email' => $user->email,
        //     'role_name' => $user->role_name,
        //     'role_name_th' => $user->role_name_th,
        //     'roles' => $user->roles->pluck('name')->values(),
        //     'roles_detail' => $user->roles->map(function ($role) {
        //         return [
        //             'name' => $role->name,
        //             'display_name_th' => $role->display_name_th ?? $role->name,
        //         ];
        //     })->values(),
        //     'permissions' => $user->getAllPermissions()->pluck('name')->values(),
        //     'abilities' => [
        //         'can_check_attendance' => $user->canCheckAttendance(),
        //         'can_edit_attendance' => $user->canEditAttendance(),
        //         'can_submit_attendance' => $user->canSubmitAttendance(),
        //         'can_view_attendance_reports' => $user->canViewAttendanceReports(),
        //         'can_view_advisor_students' => $user->canViewAdvisorStudents(),
        //         'can_view_advisor_attendance' => $user->canViewAdvisorAttendance(),
        //     ],
        // ]);
    }

    private function authUserPayload($user): array
    {
        $user->loadMissing('roles.permissions');

        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'email' => $user->email,

            // บทบาทหลักเดิม ยังเก็บไว้เพื่อไม่ให้ frontend เก่าพัง
            'role_name' => $user->role_name,
            'role_name_th' => $user->role_name_th,

            // บทบาททั้งหมดแบบเดิม
            'roles' => $user->roles->pluck('name')->values(),

            // บทบาททั้งหมดแบบมีชื่อไทย สำหรับแสดงหลายบทบาท
            'roles_detail' => $user->roles->map(function ($role) {
                return [
                    'name' => $role->name,
                    'display_name_th' => $role->display_name_th ?? $role->name,
                ];
            })->values(),

            'permissions' => $user->getAllPermissions()->pluck('name')->values(),

            'abilities' => [
                'can_check_attendance' => $user->canCheckAttendance(),
                'can_edit_attendance' => $user->canEditAttendance(),
                'can_submit_attendance' => $user->canSubmitAttendance(),
                'can_view_attendance_reports' => $user->canViewAttendanceReports(),
                'can_view_advisor_students' => $user->canViewAdvisorStudents(),
                'can_view_advisor_attendance' => $user->canViewAdvisorAttendance(),
            ],
        ];
    }

    public function logout(Request $request)
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'ออกจากระบบเรียบร้อย',
            ]);
        }

        return redirect('/login');
    }
}
