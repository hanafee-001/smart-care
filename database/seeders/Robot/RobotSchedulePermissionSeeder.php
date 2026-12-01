<?php

namespace Database\Seeders\Robot;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RobotSchedulePermissionSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        DB::transaction(function () {
            $role = Role::findByName('programmer', 'web');
            foreach ([
                'view' => ['ดูตารางสอนผ่านบริการ Robot', 'Read Robot schedule service', 30],
                'view-all' => ['ดูตารางสอนทั้งสถานศึกษา', 'Read all Robot schedules', 31],
            ] as $key => $labels) {
                $permission = Permission::updateOrCreate(['name'=>'robot.schedule.'.$key,'guard_name'=>'web'], [
                    'display_name_th'=>$labels[0], 'display_name_en'=>$labels[1], 'group'=>'robot', 'sort_order'=>$labels[2],
                ]);
                $role->givePermissionTo($permission);
            }
        });
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
