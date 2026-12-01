<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'admin';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();

        if ($user) {
            $user->loadMissing('roles.permissions');
        }

        return array_merge(parent::share($request), [
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'username' => $user->username,
                    'email' => $user->email,

                    // บทบาทหลักเดิม คงไว้เพื่อไม่ให้ส่วนเก่าพัง
                    'role_name' => $user->role_name,
                    'role_name_th' => $user->role_name_th,

                    // บทบาททั้งหมดแบบเดิม
                    'roles' => $user->roles->pluck('name')->values(),

                    // บทบาททั้งหมดแบบมีชื่อไทย สำหรับ header/dropdown
                    'roles_detail' => $user->roles->map(function ($role) {
                        return [
                            'name' => $role->name,
                            'display_name_th' => $role->display_name_th ?? $role->name,
                        ];
                    })->values(),

                    'permissions' => $user->getAllPermissions()->pluck('name')->values(),
                ] : null,
            ],

            'flash' => [
                'success' => fn() => $request->session()->get('success'),
                'error' => fn() => $request->session()->get('error'),
            ],
        ]);
    }

    // public function sharexxx(Request $request): array
    // {
    //     return array_merge(parent::share($request), [
    //         'auth' => [
    //             'user' => $request->user() ? [
    //                 'id' => $request->user()->id,
    //                 'name' => $request->user()->name,
    //                 'email' => $request->user()->email,
    //                 'role_name' => $request->user()->role_name,
    //                 'role_name_th' => $request->user()->role_name_th,
    //                 // ถ้าใช้ Spatie Permission
    //                 'roles' => $request->user()->getRoleNames(),
    //                 'permissions' => $request->user()->getAllPermissions()->pluck('name'),
    //             ] : null,
    //         ],
    //         'flash' => [
    //             'success' => fn() => $request->session()->get('success'),
    //             'error' => fn() => $request->session()->get('error'),
    //         ],
    //     ]);
    // }
}
