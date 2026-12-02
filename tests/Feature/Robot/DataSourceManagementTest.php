<?php

namespace Tests\Feature\Robot;

use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class DataSourceManagementTest extends TestCase
{
    private const URL = '/admin/robot/data-sources';
    protected function setUp(): void
    {
        parent::setUp();
        if (config('database.default') !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:' || DB::connection()->getDriverName() !== 'sqlite' || DB::connection()->getDatabaseName() !== ':memory:') {
            $this->markTestSkipped('Only isolated SQLite :memory: tests are permitted.');
        }
        $this->withoutVite();
        config(['cache.default'=>'array','permission.cache.store'=>'array','session.driver'=>'array']);
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Schema::create('users', function (Blueprint $t) { $t->id(); $t->string('name'); $t->string('username'); $t->string('email')->nullable(); $t->string('password'); $t->timestamps(); });
        foreach (['create_permission_tables','add_display_fields_to_roles_table','add_display_and_group_to_permissions_table','create_robot_data_source_policies_table'] as $suffix) {
            $files = glob(database_path('migrations/*_'.$suffix.'.php')) ?: [];
            $this->assertCount(1,$files); (require $files[0])->up();
        }
    }
    private function actor(string $role='programmer', array $actions=['view','manage']): User
    {
        $u=User::create(['name'=>'Fixture','username'=>'fixture','password'=>bcrypt('test-only-password')]);
        $u->assignRole(Role::findOrCreate($role,'web'));
        foreach ($actions as $a) $u->givePermissionTo(Permission::findOrCreate('robot.data-sources.'.$a,'web'));
        return $u;
    }
    public function test_guest_is_denied(): void { $this->getJson(self::URL)->assertUnauthorized(); }
    public function test_teacher_is_denied_even_with_permissions(): void { $this->actingAs($this->actor('teacher'))->putJson(self::URL.'/attendance',['requested'=>true,'revision'=>0])->assertForbidden(); }
    public function test_view_only_cannot_change_policy(): void { $this->actingAs($this->actor('admin',['view']))->putJson(self::URL.'/departments',['requested'=>true,'revision'=>0])->assertForbidden(); }
    public function test_unknown_source_is_rejected(): void { $this->actingAs($this->actor())->putJson(self::URL.'/users',['requested'=>true,'revision'=>0])->assertNotFound(); $this->assertDatabaseCount('robot_data_source_policies',0); }
    public function test_catalog_contains_only_metadata(): void
    {
        $this->actingAs($this->actor())->get(self::URL)->assertOk()->assertInertia(fn ($page) => $page->component('Robot/DataSources/Index', false)->has('sources',7)->where('sources.0.requested',false)->where('sources.4.access','restricted')->missing('sources.0.records'));
        $this->assertDatabaseCount('robot_data_source_policies',0);
    }
    public function test_save_records_intent_only_and_ignores_forged_fields(): void
    {
        $actor=$this->actor();
        $this->actingAs($actor)->putJson(self::URL.'/attendance',['requested'=>true,'revision'=>0,'access'=>'public','approved'=>true,'updated_by'=>999])->assertRedirect();
        $this->assertDatabaseHas('robot_data_source_policies',['source_key'=>'attendance','requested'=>true,'revision'=>1,'updated_by'=>$actor->id]);
        $this->assertFalse(Schema::hasColumn('robot_data_source_policies','approved'));
        $this->get(self::URL)->assertInertia(fn ($page) => $page->where('sources.5.access','restricted')->where('sources.5.requested',true));
    }
    public function test_stale_revision_is_rejected(): void
    {
        $this->actingAs($this->actor())->putJson(self::URL.'/departments',['requested'=>true,'revision'=>0])->assertRedirect();
        $this->putJson(self::URL.'/departments',['requested'=>false,'revision'=>0])->assertUnprocessable()->assertJsonValidationErrors('revision');
        $this->assertDatabaseHas('robot_data_source_policies',['source_key'=>'departments','requested'=>true,'revision'=>1]);
    }
    public function test_withdrawal_and_noop(): void
    {
        $this->actingAs($this->actor())->putJson(self::URL.'/departments',['requested'=>true,'revision'=>0])->assertRedirect();
        $this->putJson(self::URL.'/departments',['requested'=>false,'revision'=>1])->assertRedirect();
        $this->putJson(self::URL.'/departments',['requested'=>false,'revision'=>2])->assertRedirect();
        $this->assertDatabaseHas('robot_data_source_policies',['source_key'=>'departments','requested'=>false,'revision'=>2]);
    }
    public function test_invalid_payload_is_rejected(): void { $this->actingAs($this->actor())->putJson(self::URL.'/departments',['requested'=>'yes','revision'=>-1])->assertUnprocessable()->assertJsonValidationErrors(['requested','revision']); }
}
