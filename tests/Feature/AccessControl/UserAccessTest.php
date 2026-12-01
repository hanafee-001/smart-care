<?php

namespace Tests\Feature\AccessControl;

use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class UserAccessTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        if (config('database.default') !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:'
            || DB::connection()->getDriverName() !== 'sqlite' || DB::connection()->getDatabaseName() !== ':memory:') {
            $this->markTestSkipped('Only isolated SQLite :memory: tests are permitted.');
        }
        config(['cache.default' => 'array', 'permission.cache.store' => 'array', 'session.driver' => 'array']);
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Schema::create('users', function (Blueprint $table) {
            $table->id(); $table->string('name'); $table->string('username');
            $table->string('email')->nullable(); $table->string('password'); $table->timestamps();
        });
        foreach (['create_permission_tables', 'add_display_fields_to_roles_table', 'add_display_and_group_to_permissions_table', 'create_access_audit_logs_table'] as $suffix) {
            $files = glob(database_path('migrations/*_'.$suffix.'.php')) ?: [];
            $this->assertCount(1, $files, 'Expected exactly one migration: '.$suffix);
            (require $files[0])->up();
        }
    }

    private function person(string $name, string $role): User
    {
        $u = User::create(['name'=>$name,'username'=>$name,'password'=>bcrypt('test-only-password')]);
        $u->assignRole(Role::findOrCreate($role, 'web'));
        return $u;
    }

    private function operator(): User
    {
        $u = $this->person('operator', 'programmer');
        foreach (['users.view','users.assign-role'] as $name) $u->givePermissionTo(Permission::findOrCreate($name, 'web'));
        return $u;
    }

    private function endpoint(User $u): string { return '/admin/users/'.$u->id.'/access/robot-dashboard'; }

    public function test_guest_is_denied(): void
    {
        $this->getJson('/admin/users/1/access')->assertUnauthorized();
    }

    public function test_admin_cannot_delegate_even_with_permissions(): void
    {
        $u = $this->person('actor','admin');
        foreach (['users.view','users.assign-role'] as $name) $u->givePermissionTo(Permission::findOrCreate($name,'web'));
        $target = $this->person('target','admin');
        $this->actingAs($u)->putJson($this->endpoint($target), ['granted'=>true,'expected'=>false])->assertForbidden();
    }

    public function test_programmer_can_read_and_change_only_dashboard(): void
    {
        $actor = $this->operator(); $target = $this->person('target','admin');
        $p = Permission::findOrCreate('robot.dashboard.view','web');
        $other = Permission::findOrCreate('fixture.other','web'); $target->givePermissionTo($other);
        $this->actingAs($actor)->getJson('/admin/users/'.$target->id.'/access')->assertOk()->assertJsonPath('dashboard.editable',true)->assertJsonMissingPath('user.password');
        $this->putJson($this->endpoint($target), ['granted'=>true,'expected'=>false,'permissions'=>['users.assign-role']])->assertOk()->assertJsonPath('dashboard.direct',true);
        $this->assertTrue($target->fresh()->hasDirectPermission($p));
        $this->assertFalse($target->fresh()->hasDirectPermission(Permission::findByName('users.assign-role','web')));
        $this->putJson($this->endpoint($target), ['granted'=>false,'expected'=>true])->assertOk()->assertJsonPath('dashboard.direct',false);
        $this->assertTrue($target->fresh()->hasDirectPermission($other));
        $this->assertTrue($target->fresh()->hasRole('admin'));
    }

    public function test_inherited_permission_survives_revocation(): void
    {
        $actor=$this->operator(); $target=$this->person('target','admin');
        $p=Permission::findOrCreate('robot.dashboard.view','web'); Role::findByName('admin','web')->givePermissionTo($p); $target->givePermissionTo($p);
        $this->actingAs($actor)->putJson($this->endpoint($target), ['granted'=>false,'expected'=>true])->assertOk()->assertJsonPath('dashboard.inherited',true)->assertJsonPath('dashboard.direct',false);
        $this->assertTrue($target->fresh()->hasPermissionTo($p));
    }

    public function test_protected_targets_and_self_are_denied(): void
    {
        $actor=$this->operator(); $this->actingAs($actor);
        foreach ([$actor,$this->person('developer','programmer'),$this->person('student','student'),$this->person('guardian','guardian'),$this->person('unknown','unknown')] as $target) {
            $this->putJson($this->endpoint($target), ['granted'=>true,'expected'=>false])->assertForbidden();
        }
    }

    public function test_stale_update_and_invalid_input_are_rejected(): void
    {
        $actor=$this->operator(); $target=$this->person('target','admin'); Permission::findOrCreate('robot.dashboard.view','web');
        $this->actingAs($actor)->putJson($this->endpoint($target), ['granted'=>true,'expected'=>true])->assertStatus(409);
        $this->putJson($this->endpoint($target), ['granted'=>'invalid','expected'=>false])->assertUnprocessable();
    }

    public function test_programmer_without_write_permission_is_denied(): void
    {
        $actor=$this->operator(); $actor->revokePermissionTo('users.assign-role'); $target=$this->person('target','admin');
        $this->actingAs($actor)->putJson($this->endpoint($target), ['granted'=>true,'expected'=>false])->assertForbidden();
    }
    public function test_staff_can_receive_and_lose_dashboard_without_admin_role(): void
    {
        $actor = $this->operator();
        $permission = Permission::findOrCreate('robot.dashboard.view', 'web');
        $this->actingAs($actor);
        foreach (['teacher', 'officer', 'executive'] as $role) {
            $target = $this->person('staff-'.$role, $role);
            $this->putJson($this->endpoint($target), ['granted'=>true,'expected'=>false])->assertOk();
            $this->assertTrue($target->fresh()->hasDirectPermission($permission));
            $this->assertFalse($target->fresh()->hasRole('admin'));
            $this->putJson($this->endpoint($target), ['granted'=>false,'expected'=>true])->assertOk();
            $this->assertFalse($target->fresh()->hasPermissionTo($permission));
        }
    }

    public function test_robot_route_requires_permission(): void
    {
        $target = $this->person('teacher-robot', 'teacher');
        Permission::findOrCreate('robot.dashboard.view', 'web');
        $this->actingAs($target)->getJson('/admin/robot/dashboard')->assertForbidden();
        $route = app('router')->getRoutes()->getByName('admin.robot.dashboard');
        $this->assertNotNull($route);
        $this->assertContains('permission:robot.dashboard.view', $route->gatherMiddleware());
        $this->assertContains('auth', $route->gatherMiddleware());
    }
    public function test_actual_changes_are_audited_but_noop_and_conflict_are_not(): void
    {
        $actor = $this->operator(); $target = $this->person('audit-target', 'teacher');
        Permission::findOrCreate('robot.dashboard.view', 'web');
        $this->actingAs($actor)->putJson($this->endpoint($target), ['granted'=>true,'expected'=>false])->assertOk();
        $this->assertDatabaseHas('access_audit_logs', ['actor_id'=>$actor->id,'target_id'=>$target->id,'permission'=>'robot.dashboard.view','direct_before'=>false,'direct_after'=>true]);
        $this->putJson($this->endpoint($target), ['granted'=>true,'expected'=>true])->assertOk();
        $this->putJson($this->endpoint($target), ['granted'=>false,'expected'=>false])->assertStatus(409);
        $this->assertDatabaseCount('access_audit_logs', 1);
        $this->putJson($this->endpoint($target), ['granted'=>false,'expected'=>true])->assertOk();
        $this->assertDatabaseHas('access_audit_logs', ['target_id'=>$target->id,'direct_before'=>true,'direct_after'=>false]);
        $this->assertDatabaseCount('access_audit_logs', 2);
    }

    public function test_audit_failure_rolls_back_permission_change(): void
    {
        $actor = $this->operator(); $target = $this->person('rollback-target', 'teacher');
        $permission = Permission::findOrCreate('robot.dashboard.view', 'web');
        Schema::drop('access_audit_logs');
        $this->actingAs($actor)->putJson($this->endpoint($target), ['granted'=>true,'expected'=>false])->assertStatus(500);
        $this->assertFalse($target->fresh()->hasDirectPermission($permission));
    }

    public function test_audit_catalog_is_restricted_and_read_only(): void
    {
        $this->getJson('/admin/access-audit')->assertUnauthorized();
        $admin = $this->person('audit-admin', 'admin');
        $admin->givePermissionTo(Permission::findOrCreate('users.view', 'web'));
        $this->actingAs($admin)->getJson('/admin/access-audit')->assertForbidden();
        $actor = $this->operator();
        $version = app(\App\Http\Middleware\HandleInertiaRequests::class)->version(\Illuminate\Http\Request::create('/admin/access-audit', 'GET'));
        $this->actingAs($actor)->get('/admin/access-audit', ['X-Inertia'=>'true','X-Inertia-Version'=>$version ?? ''])->assertOk()->assertJsonPath('component','AccessAudit/Index');
        $this->postJson('/admin/access-audit', [])->assertStatus(405);
        $this->deleteJson('/admin/access-audit')->assertStatus(405);
    }
}
