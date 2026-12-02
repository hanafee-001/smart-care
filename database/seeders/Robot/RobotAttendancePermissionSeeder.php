<?php
namespace Database\Seeders\Robot;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\{Role,Permission};
use Spatie\Permission\PermissionRegistrar;
class RobotAttendancePermissionSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        DB::transaction(function(){
            $role=Role::findByName('programmer','web');$order=40;
            foreach(['assembly'=>'การเข้าแถว','attendance'=>'การเข้าเรียน','attendance-risk'=>'นักเรียนที่ควรติดตาม'] as $key=>$label){
                foreach(['view','view-all'] as $action){$p=Permission::updateOrCreate(['name'=>'robot.'.$key.'.'.$action,'guard_name'=>'web'],['display_name_th'=>'ดู'.$label.($action==='view-all'?' ทั้งสถานศึกษา':''),'display_name_en'=>'Robot '.$key.' '.$action,'group'=>'robot','sort_order'=>$order++]);$role->givePermissionTo($p);}
            }
        });app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
