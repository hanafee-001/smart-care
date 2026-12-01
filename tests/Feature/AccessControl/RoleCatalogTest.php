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

class RoleCatalogTest extends TestCase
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
        $permission = Permission::findOrCreate('roles.view', 'web');
        $role = Role::findOrCreate($roleName, 'web');
        $user = User::create(['name' => 'Test actor', 'username' => 'test-' . $roleName, 'password' => bcrypt('test-only-password')]);
        $user->assignRole($role);
        if ($allowed) $user->givePermissionTo($permission);
        return $user;
    }

    public function test_guest_cannot_read_catalog(): void
    {
        $this->getJson('/admin/roles')->assertUnauthorized();
    }

    public function test_admin_without_permission_is_forbidden(): void
    {
        $this->actingAs($this->actor('admin', false))->get('/admin/roles')->assertForbidden();
    }

    public function test_teacher_with_permission_is_outside_management_boundary(): void
    {
        $this->actingAs($this->actor('teacher', true))->get('/admin/roles')->assertForbidden();
    }


    public function test_authorized_admin_can_read_roles_and_permissions(): void
    {
        $actor = $this->actor('admin', true);

        $permission = Permission::updateOrCreate(
            [
                'name' => 'robot.dashboard.view',
                'guard_name' => 'web',
            ],
            ['group' => 'robot']
        );

        $role = Role::findOrCreate('robot_fixture_role', 'web');
        $role->givePermissionTo($permission);

        $member = User::create([
            'name' => 'Private fixture member',
            'username' => 'private-fixture',
            'password' => bcrypt('test-only-password'),
        ]);

        $member->assignRole($role);

        // Get the current Inertia asset version.
        $version = app(HandleInertiaRequests::class)
            ->version(Request::create('/admin/roles', 'GET'));

        $this->actingAs($actor)
            ->get('/admin/roles', [
                'X-Inertia' => 'true',
                'X-Inertia-Version' => $version ?? '',
            ])
            ->assertOk()
            ->assertJsonPath('component', 'Roles/Index')
            ->assertJsonFragment([
                'name' => 'robot_fixture_role',
            ])
            ->assertJsonFragment([
                'users_count' => 1,
            ])
            ->assertJsonFragment([
                'name' => 'robot.dashboard.view',
                'group' => 'robot',
            ])
            ->assertJsonMissing([
                'username' => 'private-fixture',
            ])
            ->assertDontSee('Private fixture member');
    }


    public function test_catalog_has_no_write_route(): void
    {
        $this->actingAs($this->actor('programmer', true))->post('/admin/roles', ['name' => 'unapproved-role'])->assertStatus(405);
        $this->assertDatabaseMissing('roles', ['name' => 'unapproved-role']);
    }
}
