<?php

namespace Tests\Feature\Robot;

use App\Models\User;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;
use Carbon\Carbon;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

use Tests\TestCase;

class ProtectedScheduleTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        if (config('database.default') !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:' || DB::connection()->getDriverName() !== 'sqlite' || DB::connection()->getDatabaseName() !== ':memory:') {
            $this->markTestSkipped('Only isolated SQLite :memory: tests are permitted.');
        }
        config(['cache.default'=>'array','permission.cache.store'=>'array','session.driver'=>'array']);
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Schema::create('users',function(Blueprint $t){$t->id();$t->string('name');$t->string('username');$t->string('email')->nullable();$t->string('password');$t->timestamps();});
        DB::table('users')->insert(['id'=>1,'name'=>'Fixture approver','username'=>'approver','password'=>'unused']);
        foreach (['create_permission_tables','add_display_fields_to_roles_table','add_display_and_group_to_permissions_table'] as $suffix) {
            $files=glob(database_path('migrations/*_'.$suffix.'.php')) ?: [];
            $this->assertCount(1,$files); (require $files[0])->up();
        }
        Carbon::setTestNow(Carbon::parse('2026-11-30 09:00','Asia/Bangkok'));
        Schema::create('students',function(Blueprint $t){$t->id();$t->integer('user_id');$t->integer('student_group_id');$t->string('status');$t->boolean('is_active');});
        Schema::create('executives',function(Blueprint $t){$t->id();$t->integer('user_id');$t->boolean('is_active');});
        Schema::create('student_group_advisors',function(Blueprint $t){$t->id();$t->integer('teacher_id');$t->integer('student_group_id');$t->boolean('is_primary')->default(true);$t->timestamps();});
        foreach (['create_robot_data_source_policies_table','create_robot_restricted_source_approvals_table'] as $suffix) {
            $files=glob(database_path('migrations/*_'.$suffix.'.php')) ?: [];
            $this->assertCount(1,$files); (require $files[0])->up();
        }
        Schema::create('academic_years',function(Blueprint $t){$t->id();$t->string('name_th');});
        Schema::create('academic_terms',function(Blueprint $t){$t->id();$t->unsignedBigInteger('academic_year_id');$t->integer('term');$t->date('start_date')->nullable();$t->date('end_date')->nullable();$t->string('period_start_time')->nullable();$t->integer('period_duration_minutes');$t->boolean('is_current');$t->boolean('is_active');});
        Schema::create('academic_calendar_events',function(Blueprint $t){$t->id();$t->unsignedBigInteger('academic_term_id');$t->date('event_date');$t->boolean('is_school_day');$t->boolean('affects_class_attendance');$t->boolean('is_active');});
        Schema::create('teachers',function(Blueprint $t){$t->id();$t->integer('user_id')->nullable();$t->string('prefix');$t->string('first_name');$t->string('last_name');$t->string('citizen_id');$t->boolean('is_active');});
        Schema::create('subjects',function(Blueprint $t){$t->id();$t->string('subject_code');$t->string('name_th');$t->string('status');});
        Schema::create('student_groups',function(Blueprint $t){$t->id();$t->string('group_code');$t->string('status');$t->boolean('is_active');});
        Schema::create('class_schedules',function(Blueprint $t){$t->id();foreach(['academic_term_id','teacher_id','subject_id','day_of_week','period_start','period_end'] as $c)$t->integer($c);$t->string('room')->nullable();$t->string('status');$t->boolean('is_active');$t->string('description');});
        Schema::create('class_schedule_student_groups',function(Blueprint $t){$t->id();$t->integer('class_schedule_id');$t->integer('student_group_id');$t->timestamps();});
        DB::table('robot_data_source_policies')->insert(['source_key'=>'teacher_schedule','requested'=>true,'revision'=>2,'created_at'=>now(),'updated_at'=>now()]);
        DB::table('robot_restricted_source_approvals')->insert(['source_key'=>'teacher_schedule','policy_revision'=>2,'contract_version'=>1,'approved_by'=>1,'approved_at'=>now()->subMinute()]);
        DB::table('academic_years')->insert(['id'=>1,'name_th'=>'2569']);
        DB::table('academic_terms')->insert(['id'=>1,'academic_year_id'=>1,'term'=>2,'start_date'=>'2026-11-01','end_date'=>'2027-03-31','period_start_time'=>'08:30','period_duration_minutes'=>60,'is_current'=>true,'is_active'=>true]);
        foreach ([1,2] as $id) {
            DB::table('teachers')->insert(['id'=>$id,'prefix'=>'Mr.','first_name'=>'Demo','last_name'=>(string)$id,'citizen_id'=>'PRIVATE-FIXTURE','is_active'=>true]);
            DB::table('student_groups')->insert(['id'=>$id,'group_code'=>'G'.$id,'status'=>'studying','is_active'=>true]);
        }
        DB::table('subjects')->insert(['id'=>1,'subject_code'=>'S01','name_th'=>'Demo subject','status'=>'active']);
    }
    private function add(int $start=1,int $end=2,int $teacher=1,int $group=1,array $overrides=[]): int
    {
        $id=DB::table('class_schedules')->insertGetId(array_merge(['academic_term_id'=>1,'teacher_id'=>$teacher,'subject_id'=>1,'day_of_week'=>1,'period_start'=>$start,'period_end'=>$end,'room'=>'R1','status'=>'active','is_active'=>true,'description'=>'PRIVATE-FIXTURE'],$overrides));
        DB::table('class_schedule_student_groups')->insert(['class_schedule_id'=>$id,'student_group_id'=>$group]);
        return $id;
    }
    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }
    private function actor(string $role, array $permissions = ['robot.schedule.view']): User
    {
        $user=User::create(['name'=>'Fixture','username'=>'fixture-'.uniqid(),'password'=>'unused']);
        $user->assignRole(Role::findOrCreate($role,'web'));
        foreach ($permissions as $permission) $user->givePermissionTo(Permission::findOrCreate($permission,'web'));
        return $user;
    }
    private function teacherActor(array $permissions=['robot.schedule.view']): User
    {
        $user=$this->actor('teacher',$permissions);
        DB::table('teachers')->where('id',1)->update(['user_id'=>$user->id]);
        return $user;
    }
    private function studentActor(): User
    {
        $user=$this->actor('student');
        DB::table('students')->insert(['user_id'=>$user->id,'student_group_id'=>1,'status'=>'studying','is_active'=>true]);
        return $user;
    }
    private function url(string $kind='teacher',int $id=1): string {return '/robot/internal/schedules/'.$kind.'/'.$id;}
    public function test_guest_denied(): void { $this->getJson($this->url())->assertUnauthorized(); }
    public function test_permission_required(): void { $this->actingAs($this->teacherActor([]))->getJson($this->url())->assertForbidden(); }
    public function test_teacher_self_only_and_allowlist(): void
    {
        $this->add();$this->add(1,1,2,2);$this->actingAs($this->teacherActor());
        $r=$this->getJson($this->url())->assertOk()->assertJsonPath('data.status','scheduled_now')->assertJsonCount(1,'data.daily');
        $this->assertStringNotContainsString('PRIVATE-FIXTURE',$r->getContent());
        $this->assertStringContainsString('no-store',$r->headers->get('Cache-Control'));
        $this->getJson($this->url('teacher',2))->assertForbidden();
    }
    public function test_student_own_group_only(): void
    {
        $this->add();$this->add(1,1,2,2);$this->actingAs($this->studentActor());
        $this->getJson($this->url('group'))->assertOk()->assertJsonCount(1,'data.daily')->assertJsonPath('data.daily.0.groups.0.id',1);
        $this->getJson($this->url('group',2))->assertForbidden();$this->getJson($this->url())->assertForbidden();
    }
    public function test_advisor_requires_assignment_and_permission(): void
    {
        $this->add();$u=$this->teacherActor();$this->actingAs($u);
        DB::table('student_group_advisors')->insert(['teacher_id'=>1,'student_group_id'=>1]);
        $this->getJson($this->url('group'))->assertForbidden();
        $u->givePermissionTo(Permission::findOrCreate('advisor-students.view','web'));
        $this->getJson($this->url('group'))->assertOk();$this->getJson($this->url('group',2))->assertForbidden();
    }
    public function test_mixed_roles_do_not_expand_teacher_scope(): void
    {
        $u=$this->teacherActor(['robot.schedule.view','robot.schedule.view-all']);$u->assignRole(Role::findOrCreate('admin','web'));
        $this->actingAs($u)->getJson($this->url('teacher',2))->assertForbidden();
    }
    public function test_admin_requires_explicit_all_permission(): void
    {
        $u=$this->actor('admin');$this->actingAs($u)->getJson($this->url())->assertForbidden();
        $u->givePermissionTo(Permission::findOrCreate('robot.schedule.view-all','web'));
        $this->getJson($this->url())->assertOk();$this->getJson($this->url('group',2))->assertOk();
    }
    public function test_executive_requires_active_profile(): void
    {
        $u=$this->actor('executive',['robot.schedule.view','robot.schedule.view-all']);$this->actingAs($u);
        $this->getJson($this->url())->assertForbidden();DB::table('executives')->insert(['user_id'=>$u->id,'is_active'=>true]);
        $this->getJson($this->url())->assertOk();DB::table('executives')->update(['is_active'=>false]);$this->getJson($this->url())->assertForbidden();
    }
    public function test_unrelated_role_denied_even_with_permissions(): void
    { $this->actingAs($this->actor('officer',['robot.schedule.view','robot.schedule.view-all']))->getJson($this->url())->assertForbidden(); }
    public function test_inactive_profile_denied(): void
    { $this->actingAs($this->teacherActor());DB::table('teachers')->where('id',1)->update(['is_active'=>false]);$this->getJson($this->url())->assertForbidden(); }
    public function test_revoked_approval_denied_even_with_scope(): void
    { $this->actingAs($this->teacherActor());DB::table('robot_data_source_policies')->update(['revision'=>3]);$this->getJson($this->url())->assertForbidden(); }
    public function test_forged_scope_and_date_ignored_and_public_route_absent(): void
    {
        $this->add();$this->actingAs($this->teacherActor());
        $this->getJson($this->url('teacher',2).'?teacher_id=1&role=programmer')->assertForbidden();
        $this->getJson($this->url().'?date=2020-01-01')->assertOk()->assertJsonPath('data.date','2026-11-30');
        $this->getJson('/api/robot/teacher-schedule')->assertNotFound();
    }
}
