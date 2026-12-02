<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Spatie\Permission\Models\Permission;

class PermissionController extends Controller
{
    public function index()
    {
        // Explicit response projection: no account or profile records.
        $permissions = Permission::query()
            ->with('roles:id,name,guard_name,display_name_th')
            ->orderBy('group')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name', 'guard_name', 'display_name_th', 'display_name_en', 'group', 'sort_order'])
            ->map(fn ($permission) => [
                'id' => $permission->id,
                'name' => $permission->name,
                'guard_name' => $permission->guard_name,
                'display_name_th' => $permission->display_name_th,
                'display_name_en' => $permission->display_name_en,
                'group' => $permission->group,
                'sort_order' => $permission->sort_order,
                'roles' => $permission->roles->map(fn ($role) => [
                    'id' => $role->id,
                    'name' => $role->name,
                    'display_name_th' => $role->display_name_th,
                ])->values(),
            ])->values();

        return Inertia::render('Permissions/Index', [
            'permissions' => $permissions,
        ]);
    }
}
