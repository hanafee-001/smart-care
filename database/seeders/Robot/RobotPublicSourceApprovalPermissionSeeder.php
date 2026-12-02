<?php

namespace Database\Seeders\Robot;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

class RobotPublicSourceApprovalPermissionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        DB::transaction(function () {
            $role = Role::findByName('programmer', 'web');
            foreach (['approve'=>['อนุมัติแหล่งข้อมูลสาธารณะ','Approve public data sources']] as $action=>$labels) {
                $permission = Permission::updateOrCreate(['name'=>'robot.data-sources.'.$action,'guard_name'=>'web'], ['display_name_th'=>$labels[0],'display_name_en'=>$labels[1],'group'=>'robot','sort_order'=>22]);
                $role->givePermissionTo($permission);
            }
        });
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
