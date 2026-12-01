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

class PublicDataManagementTest extends TestCase
{
    private const URL = '/admin/robot/public-data';
    private const TIME = '2026-11-20 10:00:00';

    protected function setUp(): void
    {
        parent::setUp();
        if (config('database.default') !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:' || DB::connection()->getDriverName() !== 'sqlite' || DB::connection()->getDatabaseName() !== ':memory:') {
            $this->markTestSkipped('Only isolated SQLite :memory: tests are permitted.');
        }
        config(['cache.default'=>'array','permission.cache.store'=>'array','session.driver'=>'array']);
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Schema::create('users', function (Blueprint $t) { $t->id(); $t->string('name'); $t->string('username'); $t->string('email')->nullable(); $t->string('password'); $t->timestamps(); });
        foreach (['create_permission_tables','add_display_fields_to_roles_table','add_display_and_group_to_permissions_table','create_robot_public_entries_table'] as $suffix) {
            $files = glob(database_path('migrations/*_'.$suffix.'.php')) ?: [];
            $this->assertCount(1,$files); (require $files[0])->up();
        }
        Schema::create('departments', function (Blueprint $t) { $t->id(); $t->string('code'); $t->string('name_th'); $t->string('phone')->nullable(); $t->boolean('is_active'); $t->timestamps(); });
        DB::table('departments')->insert(['id'=>1,'code'=>'DEMO','name_th'=>'Demo department','phone'=>'PRIVATE','is_active'=>true,'created_at'=>self::TIME,'updated_at'=>self::TIME]);
    }
    private function actor(string $role='programmer', array $actions=['view','create','edit']): User
    {
        $u=User::create(['name'=>'Fixture','username'=>'fixture','password'=>bcrypt('test-only-password')]);
        $u->assignRole(Role::findOrCreate($role,'web'));
        foreach ($actions as $a) $u->givePermissionTo(Permission::findOrCreate('robot.public-data.'.$a,'web'));
        return $u;
    }
    private function payload(array $extra=[]): array { return $extra + ['description'=>'Public description','source_updated_at'=>self::TIME,'token'=>null]; }
    public function test_guest_is_denied(): void { $this->getJson(self::URL)->assertUnauthorized(); }
    public function test_staff_without_management_role_is_denied(): void { $this->actingAs($this->actor('teacher'))->putJson(self::URL.'/department/1',$this->payload())->assertForbidden(); }
    public function test_view_only_cannot_create(): void { $this->actingAs($this->actor('admin',['view']))->putJson(self::URL.'/department/1',$this->payload())->assertForbidden(); }
    public function test_create_is_draft_even_with_forged_publication_fields(): void
    {
        $this->actingAs($this->actor())->putJson(self::URL.'/department/1',$this->payload(['status'=>'published','code'=>'FORGED','published_by'=>1]))->assertRedirect();
        $this->assertDatabaseHas('robot_public_entries',['code'=>'DEMO','title'=>'Demo department','status'=>'draft','published_by'=>null,'reviewed_by'=>null]);
        $this->getJson('/api/robot/departments')->assertOk()->assertJsonCount(0,'data');
    }
    public function test_stale_source_is_rejected(): void { $this->actingAs($this->actor())->putJson(self::URL.'/department/1',$this->payload(['source_updated_at'=>'2020-01-01 00:00:00']))->assertStatus(409); $this->assertDatabaseCount('robot_public_entries',0); }
    public function test_non_draft_is_not_editable(): void
    {
        $this->actingAs($this->actor())->putJson(self::URL.'/department/1',$this->payload())->assertRedirect();
        DB::table('robot_public_entries')->update(['status'=>'reviewed']);
        $this->putJson(self::URL.'/department/1',$this->payload())->assertStatus(409);
        $this->assertDatabaseHas('robot_public_entries',['status'=>'reviewed']);
    }
    public function test_draft_update_requires_current_token(): void
    {
        $this->actingAs($this->actor())->putJson(self::URL.'/department/1',$this->payload())->assertRedirect();
        $this->putJson(self::URL.'/department/1',$this->payload())->assertStatus(409);
        $e=DB::table('robot_public_entries')->first();
        $token=hash('sha256',json_encode([$e->id,$e->status,$e->code,$e->title,$e->description,$e->source_updated_at,$e->updated_at]));
        $this->putJson(self::URL.'/department/1',$this->payload(['token'=>$token,'description'=>'Updated']))->assertRedirect();
        $this->assertDatabaseHas('robot_public_entries',['description'=>'Updated','status'=>'draft']);
        $this->assertDatabaseCount('robot_public_entries',1);
    }
    public function test_inactive_source_is_rejected(): void { DB::table('departments')->update(['is_active'=>false]); $this->actingAs($this->actor())->putJson(self::URL.'/department/1',$this->payload())->assertStatus(409); $this->assertDatabaseCount('robot_public_entries',0); }
}
