<?php

namespace Database\Seeders\Robot;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

class RobotRestrictedSourceApprovalPermissionSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        DB::transaction(function () {
            $role = Role::findByName('programmer', 'web');
            foreach (['approve-restricted'=>['อนุมัติแหล่งข้อมูลจำกัดสิทธิ์','Approve restricted data sources']] as $action=>$labels) {
                $permission = Permission::updateOrCreate(['name'=>'robot.data-sources.'.$action,'guard_name'=>'web'], ['display_name_th'=>$labels[0],'display_name_en'=>$labels[1],'group'=>'robot','sort_order'=>23]);
                $role->givePermissionTo($permission);
            }
        });
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
