<?php
namespace Database\Seeders\Robot;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;
class RobotKnowledgePermissionSeeder extends Seeder {
    public function run(): void {
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        $role=Role::findByName('programmer','web');
        foreach(['view','manage','review','publish'] as $action){
            $permission=Permission::findOrCreate('robot.knowledge.'.$action,'web');
            $role->givePermissionTo($permission);
        }
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
