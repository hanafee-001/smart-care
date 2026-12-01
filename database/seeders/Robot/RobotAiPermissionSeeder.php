<?php
namespace Database\Seeders\Robot;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
final class RobotAiPermissionSeeder extends Seeder
{
    public function run(): void {
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Role::findByName('programmer','web')->givePermissionTo(Permission::findOrCreate('robot.ai-lab.use','web'));
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
