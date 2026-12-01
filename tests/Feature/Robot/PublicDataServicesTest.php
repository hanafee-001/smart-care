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

class PublicDataServicesTest extends TestCase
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
        foreach (['create_permission_tables','add_display_fields_to_roles_table','add_display_and_group_to_permissions_table','create_robot_data_source_policies_table','create_robot_public_source_approvals_table','create_robot_public_entries_table','create_robot_knowledge_items_table'] as $suffix) {
            $files = glob(database_path('migrations/*_'.$suffix.'.php')) ?: [];
            $this->assertCount(1,$files); (require $files[0])->up();
        }
        foreach (['departments','programs','subjects'] as $table) {
            Schema::create($table, function (Blueprint $t) use ($table) {
                $t->id(); $t->string($table === 'subjects' ? 'subject_code' : 'code')->nullable();
                $t->string('name_th')->nullable(); $t->string('description')->nullable(); $t->string('phone')->nullable();
                if ($table === 'subjects') $t->string('status')->default('active');
                else $t->boolean('is_active')->default(true);
                $t->timestamps();
            });
        }
    }
    private function actor(string $role='programmer', array $actions=['view','manage','approve']): User
    {
        $u=User::create(['name'=>'Fixture','username'=>'fixture','password'=>bcrypt('test-only-password')]);
        $u->assignRole(Role::findOrCreate($role,'web'));
        foreach ($actions as $a) $u->givePermissionTo(Permission::findOrCreate('robot.data-sources.'.$a,'web'));
        return $u;
    }
    private function source(string $key='departments', bool $active=true): void
    {
        DB::table($key)->insert([
            ($key === 'subjects' ? 'subject_code' : 'code')=>'D01', 'name_th'=>'Demo title',
            'phone'=>'PRIVATE-PHONE','description'=>'PRIVATE-DESCRIPTION',
            ($key === 'subjects' ? 'status' : 'is_active')=>$key === 'subjects' ? ($active?'active':'inactive') : $active,
            'created_at'=>now(),'updated_at'=>now(),
        ]);
    }
    private function propose(string $key='departments', int $revision=0): void
    {
        $this->putJson(self::URL.'/'.$key,['requested'=>true,'revision'=>$revision])->assertRedirect();
    }
    private function approve(string $key='departments', int $revision=1, bool $approved=true): void
    {
        $this->putJson(self::URL.'/'.$key.'/approval',['approved'=>$approved,'revision'=>$revision])->assertRedirect();
    }
    public function test_guest_cannot_approve(): void
    { $this->putJson(self::URL.'/departments/approval',['approved'=>true,'revision'=>0])->assertUnauthorized(); }
    public function test_manager_without_approval_permission_is_denied(): void
    { $this->actingAs($this->actor('admin',['view','manage'])); $this->propose(); $this->putJson(self::URL.'/departments/approval',['approved'=>true,'revision'=>1])->assertForbidden(); }
    public function test_teacher_with_permission_is_denied(): void
    { $this->actingAs($this->actor('teacher'))->putJson(self::URL.'/departments/approval',['approved'=>true,'revision'=>0])->assertForbidden(); }
    public function test_restricted_source_cannot_be_approved(): void
    { $this->actingAs($this->actor()); $this->propose('attendance'); $this->putJson(self::URL.'/attendance/approval',['approved'=>true,'revision'=>1])->assertNotFound(); }
    public function test_proposal_alone_does_not_publish(): void
    { $this->source(); $this->actingAs($this->actor()); $this->propose(); $this->getJson('/api/robot/departments')->assertOk()->assertJsonCount(0,'data'); }
    public function test_approval_requires_proposal_and_current_revision(): void
    { $this->actingAs($this->actor()); $this->putJson(self::URL.'/departments/approval',['approved'=>true,'revision'=>0])->assertUnprocessable(); $this->propose(); $this->putJson(self::URL.'/departments/approval',['approved'=>true,'revision'=>0])->assertUnprocessable(); }
    public function test_all_three_sources_publish_only_allowed_fields_and_active_rows(): void
    {
        $this->actingAs($this->actor());
        foreach (['departments','programs','subjects'] as $key) {
            $this->source($key); $this->source($key,false); $this->propose($key); $this->approve($key);
            $res=$this->getJson('/api/robot/'.$key)->assertOk()->assertJsonCount(1,'data')->assertJsonPath('data.0.code','D01')->assertJsonPath('data.0.title','Demo title')->assertJsonPath('data.0.description',null);
            $this->assertSame(['code','title','description','source','updated_at','visibility'],array_keys($res->json('data.0')));
            $this->assertStringNotContainsString('PRIVATE-', $res->getContent());
        }
    }
    public function test_source_changes_and_new_rows_are_live(): void
    { $this->actingAs($this->actor()); $this->source(); $this->propose(); $this->approve(); DB::table('departments')->update(['name_th'=>'Updated']); $this->getJson('/api/robot/departments')->assertJsonPath('data.0.title','Updated'); $this->source(); $this->getJson('/api/robot/departments')->assertJsonCount(2,'data'); }
    public function test_revoke_and_reapprove_require_current_revision(): void
    { $this->actingAs($this->actor()); $this->source(); $this->propose(); $this->approve(); $this->approve('departments',2,false); $this->getJson('/api/robot/departments')->assertJsonCount(0,'data'); $this->putJson(self::URL.'/departments/approval',['approved'=>true,'revision'=>2])->assertUnprocessable(); $this->approve('departments',3); $this->getJson('/api/robot/departments')->assertJsonCount(1,'data'); }
    public function test_withdrawal_and_resubmission_do_not_restore_approval(): void
    { $this->actingAs($this->actor()); $this->source(); $this->propose(); $this->approve(); $this->putJson(self::URL.'/departments',['requested'=>false,'revision'=>2])->assertRedirect(); $this->propose('departments',3); $this->getJson('/api/robot/departments')->assertJsonCount(0,'data'); }
    public function test_contract_change_invalidates_approval(): void
    { $this->actingAs($this->actor()); $this->source(); $this->propose(); $this->approve(); DB::table('robot_public_source_approvals')->update(['contract_version'=>0]); $this->getJson('/api/robot/departments')->assertJsonCount(0,'data'); }
    public function test_snapshot_fallback_after_revoke(): void
    {
        $actor=$this->actor(); $this->actingAs($actor); $this->source();
        $src=DB::table('departments')->first();
        DB::table('robot_public_entries')->insert(['entity_type'=>'department','source_id'=>$src->id,'code'=>'SNAP','title'=>'Reviewed title','description'=>'Reviewed description','source_updated_at'=>$src->updated_at,'status'=>'published','reviewed_by'=>$actor->id,'reviewed_at'=>now(),'published_by'=>$actor->id,'published_at'=>now(),'created_at'=>now(),'updated_at'=>now()]);
        $this->getJson('/api/robot/departments')->assertJsonPath('data.0.code','SNAP');
        $this->propose(); $this->approve(); $this->getJson('/api/robot/departments')->assertJsonPath('data.0.code','D01');
        $this->approve('departments',2,false); $this->getJson('/api/robot/departments')->assertJsonPath('data.0.code','SNAP');
    }
}
