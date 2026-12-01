<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    public function index()
    {
        $roles = Role::query()
            ->with('permissions:id,name,guard_name,display_name_th,display_name_en,group,sort_order')
            ->withCount('users')
            ->orderBy('sort_order')->orderBy('name')->get()
            ->map(fn ($role) => [
                'id' => $role->id,
                'name' => $role->name,
                'display_name_th' => $role->display_name_th,
                'display_name_en' => $role->display_name_en,
                'description' => $role->description,
                'guard_name' => $role->guard_name,
                'users_count' => $role->users_count,
                'permissions' => $role->permissions->sortBy([['group', 'asc'], ['sort_order', 'asc'], ['name', 'asc']])->map(fn ($p) => [
                    'id' => $p->id,
                    'name' => $p->name,
                    'display_name_th' => $p->display_name_th,
                    'display_name_en' => $p->display_name_en,
                    'group' => $p->group,
                    'guard_name' => $p->guard_name,
                ])->values(),
            ])->values();

        return Inertia::render('Roles/Index', ['roles' => $roles]);
    }
}
