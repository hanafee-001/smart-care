<?php

namespace Database\Seeders\Robot;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

class RobotPermissionSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)
            ->forgetCachedPermissions();

        $permission = Permission::updateOrCreate(
            [
                'name' => 'robot.dashboard.view',
                'guard_name' => 'web',
            ],
            [
                'display_name_th' => 'ดูแดชบอร์ดหุ่นยนต์',
                'display_name_en' => 'View robot dashboard',
                'group' => 'robot',
                'sort_order' => 1,
            ]
        );

        $programmer = Role::findByName('programmer', 'web');

        $programmer->givePermissionTo($permission);

        app(PermissionRegistrar::class)
            ->forgetCachedPermissions();
    }
}
