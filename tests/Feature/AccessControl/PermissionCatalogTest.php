<?php

namespace Tests\Feature\AccessControl;

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class PermissionCatalogTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        if (
            config('database.default') !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:'
            || DB::connection()->getDriverName() !== 'sqlite' || DB::connection()->getDatabaseName() !== ':memory:'
        ) {
            $this->markTestSkipped('Only isolated SQLite :memory: tests are permitted.');
        }
        config(['cache.default' => 'array', 'permission.cache.store' => 'array', 'session.driver' => 'array']);
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('username');
            $table->string('email')->nullable();
            $table->string('password');
            $table->timestamps();
        });
        foreach (['create_permission_tables', 'add_display_fields_to_roles_table', 'add_display_and_group_to_permissions_table'] as $suffix) {
            $files = glob(database_path('migrations/*_' . $suffix . '.php')) ?: [];
            $this->assertCount(1, $files, 'Expected exactly one migration: ' . $suffix);
            (require $files[0])->up();
        }
    }

    private function actor(string $roleName, bool $allowed): User
    {
        $permission = Permission::findOrCreate('permissions.view', 'web');
        $role = Role::findOrCreate($roleName, 'web');
        $user = User::create(['name' => 'Test actor', 'username' => 'test-' . $roleName, 'password' => bcrypt('test-only-password')]);
        $user->assignRole($role);
        if ($allowed) $user->givePermissionTo($permission);
        return $user;
    }

    public function test_guest_cannot_read_catalog(): void
    {
        $this->getJson('/admin/permissions')->assertUnauthorized();
    }

    public function test_admin_without_permission_is_forbidden(): void
    {
        $this->actingAs($this->actor('admin', false))->get('/admin/permissions')->assertForbidden();
    }

    public function test_teacher_with_permission_is_outside_management_boundary(): void
    {
        $this->actingAs($this->actor('teacher', true))->get('/admin/permissions')->assertForbidden();
    }


    public function test_authorized_admin_can_read_catalog(): void
    {
        $user = $this->actor('admin', true);

        $robot = Permission::updateOrCreate(
            [
                'name' => 'robot.dashboard.view',
                'guard_name' => 'web',
            ],
            ['group' => 'robot']
        );

        $role = Role::findOrCreate('admin', 'web');
        $role->givePermissionTo($robot);

        // Get the current Inertia asset version.
        $version = app(HandleInertiaRequests::class)
            ->version(Request::create('/admin/permissions', 'GET'));

        $this->actingAs($user)
            ->get('/admin/permissions', [
                'X-Inertia' => 'true',
                'X-Inertia-Version' => $version ?? '',
            ])
            ->assertOk()
            ->assertJsonPath('component', 'Permissions/Index')
            ->assertJsonFragment([
                'name' => 'robot.dashboard.view',
                'group' => 'robot',
            ])
            ->assertJsonMissingPath('props.permissions.0.users');
    }


    public function test_catalog_has_no_write_route(): void
    {
        $this->actingAs($this->actor('programmer', true))->post('/admin/permissions', ['name' => 'fake.permission'])->assertStatus(405);
        $this->assertDatabaseMissing('permissions', ['name' => 'fake.permission']);
    }
}
