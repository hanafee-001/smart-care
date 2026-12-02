<?php

namespace Database\Seeders\Robot;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

class RobotDataSourcePermissionSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        DB::transaction(function () {
            $role = Role::findByName('programmer', 'web');
            foreach (['view'=>['ดูแหล่งข้อมูล','View data sources'], 'manage'=>['จัดการแผนการใช้แหล่งข้อมูล','Manage data source plans']] as $action=>$labels) {
                $permission = Permission::updateOrCreate(['name'=>'robot.data-sources.'.$action,'guard_name'=>'web'], ['display_name_th'=>$labels[0],'display_name_en'=>$labels[1],'group'=>'robot','sort_order'=>20+array_search($action,['view','manage'])]);
                $role->givePermissionTo($permission);
            }
        });
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
