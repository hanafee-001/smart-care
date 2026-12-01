<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;

class UserAccessController extends Controller
{
    private const DELEGATABLE = 'robot.dashboard.view';

    private function mayWrite(Request $request, User $user): bool
    {
        return $request->user()->hasRole('programmer')
            && $request->user()->hasPermissionTo('users.assign-role', 'web')
            && $request->user()->id !== $user->id
            && $user->hasAnyRole(['admin', 'teacher', 'officer', 'executive'])
            && !$user->hasAnyRole(['programmer', 'student', 'guardian', 'parent']);
    }

    private function snapshot(Request $request, User $user): array
    {
        $user->load(['roles.permissions', 'permissions']);
        $direct = $user->permissions->where('guard_name', 'web');
        $roles = $user->roles->where('guard_name', 'web');
        $inherited = $roles->flatMap(fn ($role) => $role->permissions)->where('guard_name', 'web');
        $permission = Permission::query()->where('guard_name', 'web')->where('name', self::DELEGATABLE)->first();
        $items = $direct->concat($inherited)->unique('id')->sortBy('name')->values()->map(function ($p) use ($direct, $roles) {
            return [
                'name' => $p->name, 'label' => $p->display_name_th ?? $p->name,
                'english' => $p->display_name_en ?? '', 'group' => $p->group ?? 'other',
                'direct' => $direct->contains('id', $p->id),
                'roles' => $roles->filter(fn ($r) => $r->permissions->contains('id', $p->id))->pluck('name')->values(),
            ];
        });
        return [
            'user' => ['id' => $user->id, 'name' => $user->name],
            'roles' => $roles->map(fn ($r) => ['name' => $r->name, 'label' => $r->display_name_th ?? $r->name])->values(),
            'permissions' => $items,
            'dashboard' => [
                'available' => (bool) $permission,
                'direct' => $permission && $direct->contains('id', $permission->id),
                'inherited' => $permission && $inherited->contains('id', $permission->id),
                'editable' => (bool) $permission && $this->mayWrite($request, $user),
            ],
        ];
    }

    public function show(Request $request, User $user)
    {
        return response()->json($this->snapshot($request, $user))->header('Cache-Control', 'no-store');
    }

    public function update(Request $request, User $user)
    {
        abort_unless($this->mayWrite($request, $user), 403);
        $data = $request->validate(['granted' => ['required', 'boolean'], 'expected' => ['required', 'boolean']]);
        return DB::transaction(function () use ($request, $user, $data) {
            $target = User::query()->lockForUpdate()->findOrFail($user->id);
            abort_unless($this->mayWrite($request, $target), 403);
            $permission = Permission::query()->where('guard_name', 'web')->where('name', self::DELEGATABLE)->first();
            abort_unless($permission, 409, 'Robot Dashboard permission is not installed.');
            $before = $target->permissions()->whereKey($permission->getKey())->exists();
            abort_unless($before === (bool) $data['expected'], 409, 'Permission changed. Reload and try again.');
            $desired = (bool) $data['granted'];
            if ($before !== $desired) {
                if ($desired) {
                    $target->givePermissionTo($permission);
                } else {
                    $target->revokePermissionTo($permission);
                }
            }
            // Read the persisted pivot, not the previously loaded relation.
            $after = $target->permissions()->whereKey($permission->getKey())->exists();
            abort_unless($after === $desired, 500, 'Permission update could not be verified.');
            if ($before !== $after) {
                DB::table('access_audit_logs')->insert([
                    'actor_id' => $request->user()->id,
                    'target_id' => $target->id,
                    'permission' => $permission->name,
                    'guard_name' => $permission->guard_name,
                    'direct_before' => $before,
                    'direct_after' => $after,
                    'created_at' => now(),
                ]);
            }
            return response()->json($this->snapshot($request, $target))->header('Cache-Control', 'no-store');
        });
    }
}
