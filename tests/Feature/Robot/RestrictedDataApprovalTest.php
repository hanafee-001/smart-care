<?php

namespace Tests\Feature\Robot;

use App\Models\User;
use App\Services\Robot\RestrictedDataApprovalService;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class RestrictedDataApprovalTest extends TestCase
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
        foreach (['create_permission_tables','add_display_fields_to_roles_table','add_display_and_group_to_permissions_table','create_robot_data_source_policies_table','create_robot_public_source_approvals_table','create_robot_restricted_source_approvals_table','create_robot_public_entries_table','create_robot_knowledge_items_table'] as $suffix) {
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
    private function actor(string $role='programmer', array $actions=['view','manage','approve-restricted']): User
    {
        $u=User::create(['name'=>'Fixture','username'=>'fixture','password'=>bcrypt('test-only-password')]);
        $u->assignRole(Role::findOrCreate($role,'web'));
        foreach ($actions as $a) $u->givePermissionTo(Permission::findOrCreate('robot.data-sources.'.$a,'web'));
        return $u;
    }
    private function propose(int $revision=0): void
    { $this->putJson(self::URL.'/teacher_schedule',['requested'=>true,'revision'=>$revision])->assertRedirect(); }
    private function approve(int $revision=1, bool $approved=true): void
    { $this->putJson(self::URL.'/teacher_schedule/restricted-approval',['approved'=>$approved,'revision'=>$revision])->assertRedirect(); }
    private function approved(): bool
    { return app(RestrictedDataApprovalService::class)->approved('teacher_schedule'); }
    public function test_guest_denied(): void
    { $this->putJson(self::URL.'/teacher_schedule/restricted-approval',['approved'=>true,'revision'=>1])->assertUnauthorized(); }
    public function test_public_approver_cannot_approve_restricted(): void
    { $this->actingAs($this->actor('programmer',['view','manage','approve'])); $this->propose(); $this->putJson(self::URL.'/teacher_schedule/restricted-approval',['approved'=>true,'revision'=>1])->assertForbidden(); }
    public function test_teacher_denied_even_with_permission(): void
    { $this->actingAs($this->actor('teacher'))->putJson(self::URL.'/teacher_schedule/restricted-approval',['approved'=>true,'revision'=>1])->assertForbidden(); }
    public function test_only_supported_restricted_sources_can_be_approved(): void
    { $this->actingAs($this->actor()); foreach (['departments','programs','subjects','users'] as $key) $this->putJson(self::URL.'/'.$key.'/restricted-approval',['approved'=>true,'revision'=>1])->assertNotFound(); }
    public function test_proposal_and_current_revision_required(): void
    { $this->actingAs($this->actor()); $this->putJson(self::URL.'/teacher_schedule/restricted-approval',['approved'=>true,'revision'=>0])->assertUnprocessable(); $this->propose(); $this->assertFalse($this->approved()); $this->putJson(self::URL.'/teacher_schedule/restricted-approval',['approved'=>true,'revision'=>0])->assertUnprocessable(); }
    public function test_approval_records_actor_and_metadata_only(): void
    { $actor=$this->actor(); $this->actingAs($actor); $this->propose(); $this->putJson(self::URL.'/teacher_schedule/restricted-approval',['approved'=>true,'revision'=>1,'approved_by'=>999,'contract_version'=>999])->assertRedirect(); $this->assertTrue($this->approved()); $this->assertDatabaseHas('robot_restricted_source_approvals',['source_key'=>'teacher_schedule','approved_by'=>$actor->id,'contract_version'=>1,'policy_revision'=>2]); $this->assertDatabaseCount('robot_public_source_approvals',0); $this->get(self::URL)->assertInertia(fn($page)=>$page->where('sources.3.restrictedApproved',true)->where('sources.3.liveApproved',false)->where('canApproveRestricted',true)); }
    public function test_restricted_access_status_is_separate_from_approval(): void
    {
        $this->actingAs($this->actor());
        $this->get(self::URL)->assertInertia(fn($page) => $page
            ->where('sources.3.restrictedApproved', false)
            ->where('sources.3.restrictedAccessStatus', 'not_allowed')
            ->where('sources.0.restrictedAccessStatus', null));
        $this->propose();
        $this->approve();
        $this->get(self::URL)->assertInertia(fn($page) => $page
            ->where('sources.3.restrictedApproved', true)
            ->where('sources.3.restrictedAccessStatus', 'unavailable'));
        $this->approve(2, false);
        $this->get(self::URL)->assertInertia(fn($page) => $page
            ->where('sources.3.restrictedApproved', false)
            ->where('sources.3.restrictedAccessStatus', 'not_allowed'));
    }
    public function test_revoke_and_noop(): void
    { $this->actingAs($this->actor()); $this->propose(); $this->approve(); $this->approve(2); $this->approve(2,false); $this->assertFalse($this->approved()); $this->assertDatabaseCount('robot_restricted_source_approvals',0); $this->assertDatabaseHas('robot_data_source_policies',['source_key'=>'teacher_schedule','revision'=>3]); }
    public function test_withdrawal_and_resubmission_do_not_restore_approval(): void
    { $this->actingAs($this->actor()); $this->propose(); $this->approve(); $this->putJson(self::URL.'/teacher_schedule',['requested'=>false,'revision'=>2])->assertRedirect(); $this->assertFalse($this->approved()); $this->propose(3); $this->assertFalse($this->approved()); $this->approve(4); $this->assertTrue($this->approved()); }
    public function test_contract_change_invalidates_approval(): void
    { $this->actingAs($this->actor()); $this->propose(); $this->approve(); DB::table('robot_restricted_source_approvals')->update(['contract_version'=>0]); $this->assertFalse($this->approved()); }
    public function test_public_route_stays_separate_and_no_schedule_api(): void
    { $this->actingAs($this->actor('programmer',['view','manage','approve','approve-restricted'])); $this->propose(); $this->approve(); $this->putJson(self::URL.'/teacher_schedule/approval',['approved'=>true,'revision'=>2])->assertNotFound(); $this->getJson('/api/robot/teacher-schedule')->assertNotFound(); $this->getJson('/api/robot/departments')->assertOk()->assertJsonCount(0,'data'); }

    public function test_attendance_sources_are_independent_and_not_ready_for_robot(): void
    {
        $actor = $this->actor();
        $this->actingAs($actor);
        $service = app(RestrictedDataApprovalService::class);
        $this->get(self::URL)->assertInertia(fn($page) => $page
            ->where('sources.4.restrictedApprovalSupported', true)
            ->where('sources.5.restrictedApprovalSupported', true)
            ->where('sources.6.restrictedApprovalSupported', true));
        foreach (['assembly', 'attendance'] as $key) {
            $this->putJson(self::URL.'/'.$key, ['requested'=>true,'revision'=>0])->assertRedirect();
            $this->assertFalse($service->approved($key));
        }
        $this->putJson(self::URL.'/assembly/restricted-approval', ['approved'=>true,'revision'=>1,'approved_by'=>999,'contract_version'=>999])->assertRedirect();
        $this->assertTrue($service->approved('assembly'));
        $this->assertFalse($service->approved('attendance'));
        $this->assertFalse($service->approved('teacher_schedule'));
        $this->assertDatabaseHas('robot_restricted_source_approvals', ['source_key'=>'assembly','approved_by'=>$actor->id,'contract_version'=>1,'policy_revision'=>2]);
        $this->putJson(self::URL.'/attendance/restricted-approval', ['approved'=>true,'revision'=>1])->assertRedirect();
        $this->get(self::URL)->assertInertia(fn($page) => $page
            ->where('sources.4.restrictedApproved', true)
            ->where('sources.4.restrictedAccessStatus', 'unavailable')
            ->where('sources.5.restrictedApproved', true)
            ->where('sources.5.restrictedAccessStatus', 'unavailable'));
        $this->putJson(self::URL.'/assembly/restricted-approval', ['approved'=>false,'revision'=>2])->assertRedirect();
        $this->assertFalse($service->approved('assembly'));
        $this->assertTrue($service->approved('attendance'));
        $this->assertDatabaseCount('robot_public_source_approvals', 0);
    }

    public function test_attendance_requires_proposal_and_current_revision(): void
    {
        $this->actingAs($this->actor());
        foreach (['assembly','attendance'] as $key) {
            $url = self::URL.'/'.$key;
            $this->putJson($url.'/restricted-approval', ['approved'=>true,'revision'=>0])->assertUnprocessable();
            $this->putJson($url, ['requested'=>true,'revision'=>0])->assertRedirect();
            $this->putJson($url.'/restricted-approval', ['approved'=>true,'revision'=>0])->assertUnprocessable();
            $this->putJson($url.'/restricted-approval', ['approved'=>true,'revision'=>1])->assertRedirect();
            $this->putJson($url, ['requested'=>false,'revision'=>2])->assertRedirect();
            $this->putJson($url, ['requested'=>true,'revision'=>3])->assertRedirect();
            $this->assertFalse(app(RestrictedDataApprovalService::class)->approved($key));
            $this->putJson($url.'/restricted-approval', ['approved'=>true,'revision'=>4])->assertRedirect();
            $this->assertTrue(app(RestrictedDataApprovalService::class)->approved($key));
            DB::table('robot_restricted_source_approvals')->where('source_key',$key)->update(['contract_version'=>0]);
            $this->assertFalse(app(RestrictedDataApprovalService::class)->approved($key));
        }
    }

    public function test_attendance_public_approval_and_unauthorized_delivery_are_denied(): void
    {
        $this->actingAs($this->actor('programmer',['view','manage','approve','approve-restricted']));
        foreach (['assembly','attendance'] as $key) {
            $this->putJson(self::URL.'/'.$key, ['requested'=>true,'revision'=>0])->assertRedirect();
            $this->putJson(self::URL.'/'.$key.'/approval', ['approved'=>true,'revision'=>1])->assertNotFound();
            $this->putJson(self::URL.'/'.$key.'/restricted-approval', ['approved'=>true,'revision'=>1])->assertRedirect();
            $this->getJson('/api/robot/'.$key)->assertNotFound();
        }
        $this->getJson('/robot/internal/assembly/student/1')->assertForbidden();
        $this->getJson('/robot/internal/attendance/student/1')->assertForbidden();
    }

    public function test_attendance_public_approver_cannot_approve_restricted(): void
    {
        $this->actingAs($this->actor('programmer',['view','manage','approve']));
        foreach (['assembly','attendance'] as $key) {
            $this->putJson(self::URL.'/'.$key, ['requested'=>true,'revision'=>0])->assertRedirect();
            $this->putJson(self::URL.'/'.$key.'/restricted-approval', ['approved'=>true,'revision'=>1])->assertForbidden();
            $this->assertFalse(app(RestrictedDataApprovalService::class)->approved($key));
        }
    }
    public function test_risk_approval_is_independent(): void
    {
        $this->actingAs($this->actor());
        $url=self::URL.'/attendance_risk';
        $this->putJson($url,['requested'=>true,'revision'=>0])->assertRedirect();
        $this->putJson($url.'/restricted-approval',['approved'=>true,'revision'=>1])->assertRedirect();
        $service=app(RestrictedDataApprovalService::class);
        $this->assertTrue($service->approved('attendance_risk'));
        $this->assertFalse($service->approved('attendance'));
        $this->get(self::URL)->assertInertia(fn($page)=>$page->where('sources.6.restrictedAccessStatus','unavailable'));
        $this->putJson($url.'/restricted-approval',['approved'=>false,'revision'=>2])->assertRedirect();
        $this->assertFalse($service->approved('attendance_risk'));
    }
}
