<?php

namespace App\Support;

use App\Models\User;
use Spatie\Permission\Models\Role;

class AccountAuthorization
{
    public static function requirePermission(User $actor, string $permission): void
    {
        abort_unless($actor->checkPermissionTo($permission, 'web'), 403);
    }

    public static function target(User $actor, User $target): void
    {
        abort_if($actor->id === $target->id, 403, 'ไม่สามารถจัดการบัญชีตนเองผ่านเมนูนี้');
        if (!$actor->hasRole('programmer')) {
            abort_if($target->hasAnyRole(['programmer', 'admin', 'super-admin']), 403);
            abort_if($target->getAllPermissions()->pluck('name')->diff($actor->getAllPermissions()->pluck('name'))->isNotEmpty(), 403);
        }
    }

    public static function roles(User $actor, array $names): void
    {
        self::requirePermission($actor, 'users.assign-role');
        foreach ($names as $name) {
            $role = Role::findByName($name, 'web');
            if (!$actor->hasRole('programmer')) {
                abort_if(in_array($name, ['programmer', 'admin', 'super-admin'], true), 403);
                abort_if($role->permissions->pluck('name')->diff($actor->getAllPermissions()->pluck('name'))->isNotEmpty(), 403);
            }
        }
    }

    public static function create(User $actor, array $roles): void
    {
        self::requirePermission($actor, 'users.create');
        self::roles($actor, $roles);
    }

    public static function linked(User $actor, ?User $target, array $data, string $role): void
    {
        if ($target && !empty($data['delete_user'])) {
            self::delete($actor, $target);
        } elseif ($target && !empty($data['update_user'])) {
            self::target($actor, $target);
            self::requirePermission($actor, 'users.edit');
            if (!empty($data['user_password'])) {
                self::requirePermission($actor, 'users.reset-password');
            }
        } elseif (!$target && !empty($data['create_user'])) {
            self::create($actor, [$role]);
        }
    }

    public static function delete(User $actor, User $target): void
    {
        self::target($actor, $target);
        self::requirePermission($actor, 'users.delete');
        // Privileged accounts must not be deleted through these screens.
        abort_if($target->hasAnyRole(['programmer', 'super-admin']), 403);
    }
}
