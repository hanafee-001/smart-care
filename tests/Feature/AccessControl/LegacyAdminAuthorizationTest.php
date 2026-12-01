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

class LegacyAdminAuthorizationTest extends TestCase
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

    private function modules(): array
    {
        return [
            'dashboard' => 'dashboard',
            'departments' => 'departments',
            'programs' => 'programs',
            'executives' => 'executives',
            'teachers' => 'teachers',
            'guardians' => 'guardians',
            'students' => 'students',
            'groups' => 'groups',
            'subjects' => 'subjects',
            'class-schedules' => 'schedules',
            'academic-years' => 'academic-years',
            'enrollments' => 'enrollments',
        ];
    }

    public function test_robot_teacher_cannot_read_legacy_admin_modules(): void
    {
        $user = $this->person('robot-teacher', 'teacher');
        $user->givePermissionTo(Permission::findOrCreate('robot.dashboard.view', 'web'));
        foreach ($this->modules() as $path => $prefix) {
            $user->givePermissionTo(Permission::findOrCreate($prefix.'.view', 'web'));
        }
        $this->actingAs($user);
        foreach ($this->modules() as $path => $prefix) {
            $this->getJson('/admin/'.$path)->assertForbidden();
        }
    }

    public function test_admin_without_view_permission_is_denied(): void
    {
        $this->actingAs($this->person('limited-admin', 'admin'));
        foreach ($this->modules() as $path => $prefix) {
            Permission::findOrCreate($prefix.'.view', 'web');
            $this->getJson('/admin/'.$path)->assertForbidden();
        }
    }

    public function test_legacy_routes_have_action_guards(): void
    {
        $routes = app('router')->getRoutes();
        foreach ($this->modules() as $path => $prefix) {
            $actions = $path === 'dashboard' ? ['index'=>'view'] : [
                'index'=>'view', 'store'=>'create', 'update'=>'edit', 'destroy'=>'delete',
            ];
            foreach ($actions as $action => $permission) {
                $name = $path === 'dashboard' ? 'admin.admin.dashboard' : 'admin.'.$path.'.'.$action;
                $route = $routes->getByName($name);
                if ($path === 'dashboard' && !$route) $route = $routes->getByName('admin.dashboard');
                $this->assertNotNull($route, $name);
                $guards = $route->gatherMiddleware();
                $this->assertContains('role:programmer|admin', $guards, $name);
                $this->assertContains('permission:'.$prefix.'.'.$permission, $guards, $name);
            }
        }
        foreach ([
            'admin.academic-years.terms.store'=>'academic-years.create',
            'admin.academic-terms.update'=>'academic-years.edit',
            'admin.academic-terms.destroy'=>'academic-years.delete',
            'admin.academic-terms.set-current'=>'academic-years.edit',
            'admin.students.import.template'=>'students.import',
            'admin.students.import'=>'students.import',
            'admin.enrollments.schedules-by-teacher'=>'enrollments.view',
            'admin.enrollments.bulk-store-selected'=>'enrollments.create',
            'admin.enrollments.drop'=>'enrollments.edit',
            'admin.enrollments.restore'=>'enrollments.edit',
        ] as $name => $permission) {
            $route = $routes->getByName($name);
            $this->assertNotNull($route, $name);
            $this->assertContains('role:programmer|admin', $route->gatherMiddleware(), $name);
            $this->assertContains('permission:'.$permission, $route->gatherMiddleware(), $name);
        }
    }
}
