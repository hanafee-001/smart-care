<?php

namespace Database\Seeders\Robot;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\{Permission, Role};
use Spatie\Permission\PermissionRegistrar;

final class RobotAiProviderPermissionSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Role::findByName('programmer', 'web')->givePermissionTo(Permission::findOrCreate('robot.ai-providers.manage', 'web'));
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
