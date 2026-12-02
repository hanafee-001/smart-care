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

class UserAuthorizationHardeningTest extends TestCase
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
        foreach (['create_permission_tables', 'add_display_fields_to_roles_table', 'add_display_and_group_to_permissions_table'] as $suffix) {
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

    private function actor(array $permissions, string $role = 'admin'): User
    {
        $actor = $this->person('actor', $role);
        foreach ($permissions as $name) {
            $actor->givePermissionTo(Permission::findOrCreate($name, 'web'));
        }
        return $actor;
    }

    private function payload(User $target, array $extra = []): array
    {
        return array_merge(['name'=>'Updated', 'username'=>$target->username, 'roles'=>['teacher']], $extra);
    }

    public function test_admin_without_view_is_denied(): void
    {
        $this->actingAs($this->actor([]))->getJson('/admin/users')->assertForbidden();
    }

    public function test_profile_edit_cannot_reset_password(): void
    {
        $actor=$this->actor(['users.edit']); $target=$this->person('target','teacher');
        $this->actingAs($actor)->putJson('/admin/users/'.$target->id, $this->payload($target,['password'=>'new-test-password']))->assertForbidden();
        $this->assertSame('target', $target->fresh()->name);
    }

    public function test_profile_edit_cannot_change_roles(): void
    {
        $actor=$this->actor(['users.edit']); $target=$this->person('target','teacher'); Role::findOrCreate('officer','web');
        $this->actingAs($actor)->putJson('/admin/users/'.$target->id, $this->payload($target,['roles'=>['officer']]))->assertForbidden();
        $this->assertTrue($target->fresh()->hasRole('teacher'));
    }

    public function test_unchanged_roles_allow_profile_edit(): void
    {
        $actor=$this->actor(['users.edit']); $target=$this->person('target','teacher');
        $this->actingAs($actor)->putJson('/admin/users/'.$target->id, $this->payload($target))->assertRedirect();
        $this->assertSame('Updated', $target->fresh()->name);
    }

    public function test_admin_cannot_assign_privileged_role(): void
    {
        $actor=$this->actor(['users.assign-role']); $target=$this->person('target','teacher');
        $this->actingAs($actor)->putJson('/admin/users/'.$target->id.'/roles',['roles'=>['admin']])->assertForbidden();
    }

    public function test_admin_cannot_reset_programmer_password(): void
    {
        $actor=$this->actor(['users.reset-password']); $target=$this->person('target','programmer');
        $this->actingAs($actor)->putJson('/admin/users/'.$target->id.'/reset-password',['password'=>'new-test-password'])->assertForbidden();
    }

    public function test_linked_account_requires_reset_permission(): void
    {
        $actor=$this->actor(['users.edit']); $target=$this->person('target','teacher');
        $this->expectException(\Symfony\Component\HttpKernel\Exception\HttpException::class);
        \App\Support\AccountAuthorization::linked($actor,$target,['update_user'=>true,'user_password'=>'new-test-password'],'teacher');
    }
}
