<?php

namespace Database\Seeders\Robot;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

class RobotPublicDataPermissionSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        DB::transaction(function () {
            $role = Role::findByName('programmer', 'web');
            foreach (['view'=>['ดูข้อมูลสาธารณะ','View public data'], 'create'=>['สร้างฉบับร่างข้อมูลสาธารณะ','Create public data draft'], 'edit'=>['แก้ไขฉบับร่างข้อมูลสาธารณะ','Edit public data draft']] as $action=>$labels) {
                $permission = Permission::updateOrCreate(['name'=>'robot.public-data.'.$action,'guard_name'=>'web'], ['display_name_th'=>$labels[0],'display_name_en'=>$labels[1],'group'=>'robot','sort_order'=>10+array_search($action,['view','create','edit'])]);
                $role->givePermissionTo($permission);
            }
        });
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
