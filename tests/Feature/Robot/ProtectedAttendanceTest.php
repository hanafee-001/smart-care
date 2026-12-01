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

class ProtectedAttendanceTest extends TestCase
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
        Schema::create('student_groups',function(Blueprint $t){$t->id();$t->string('group_code');$t->integer('department_id')->default(1);$t->string('status');$t->boolean('is_active');});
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
        Schema::create('attendance_sessions',function(Blueprint $t){$t->id();foreach(['academic_term_id','subject_id','student_group_id','period_start','period_end'] as $c)$t->integer($c);$t->date('session_date');$t->string('status');$t->timestamp('submitted_at')->nullable();});
        Schema::create('attendance_records',function(Blueprint $t){$t->id();$t->integer('attendance_session_id');$t->integer('student_id');$t->string('attendance_status');$t->string('remark');});
        foreach(['attendance','attendance_risk','assembly'] as $key){
            DB::table('robot_data_source_policies')->insert(['source_key'=>$key,'requested'=>true,'revision'=>2,'created_at'=>now(),'updated_at'=>now()]);
            DB::table('robot_restricted_source_approvals')->insert(['source_key'=>$key,'policy_revision'=>2,'contract_version'=>1,'approved_by'=>1,'approved_at'=>now()->subMinute()]);
        }
        foreach([1,2] as $id)DB::table('students')->insert(['id'=>$id,'user_id'=>0,'student_group_id'=>$id,'status'=>'studying','is_active'=>true]);
    }

    protected function tearDown(): void {Carbon::setTestNow();parent::tearDown();}
    private function actor(string $role,array $permissions): User
    {
        $u=User::create(['name'=>'Fixture','username'=>'fixture-'.uniqid(),'password'=>'unused']);$u->assignRole(Role::findOrCreate($role,'web'));
        foreach($permissions as $p)$u->givePermissionTo(Permission::findOrCreate($p,'web'));return $u;
    }
    private function studentActor(): User
    {$u=$this->actor('student',['robot.attendance.view','robot.assembly.view','robot.attendance-risk.view']);DB::table('students')->where('id',1)->update(['user_id'=>$u->id]);return $u;}
    private function advisorActor(): User
    {$u=$this->actor('teacher',['robot.attendance.view','robot.attendance-risk.view','advisor-students.view']);DB::table('teachers')->where('id',1)->update(['user_id'=>$u->id]);DB::table('student_group_advisors')->insert(['teacher_id'=>1,'student_group_id'=>1]);return $u;}
    private function record(string $status,int $student=1,int $group=1,string $state='submitted',string $date='2026-11-30',int $subject=1): void
    {$s=DB::table('attendance_sessions')->insertGetId(['academic_term_id'=>1,'subject_id'=>$subject,'student_group_id'=>$group,'period_start'=>1,'period_end'=>2,'session_date'=>$date,'status'=>$state]);DB::table('attendance_records')->insert(['attendance_session_id'=>$s,'student_id'=>$student,'attendance_status'=>$status,'remark'=>'PRIVATE-FIXTURE']);}
    private function personalUrl(int $id=1): string {return '/robot/internal/attendance/student/'.$id;}
    private function riskUrl(): string {return '/robot/internal/analytics/attendance-risk';}
    public function test_guest_denied(): void {$this->getJson($this->personalUrl())->assertUnauthorized();$this->getJson($this->riskUrl())->assertUnauthorized();}
    public function test_student_self_only_and_no_private_fields(): void
    {$this->record('present');$this->record('absent',2,2);$this->actingAs($this->studentActor());$r=$this->getJson($this->personalUrl())->assertOk()->assertJsonPath('data.term_summary.recorded_periods',2);$this->assertStringNotContainsString('PRIVATE-FIXTURE',$r->getContent());$this->getJson($this->personalUrl(2))->assertForbidden();$this->getJson($this->riskUrl())->assertForbidden();}
    public function test_credits_and_scores_use_existing_calculation(): void
    {$this->record('present');$this->record('personal_leave');$this->record('absent');$this->actingAs($this->studentActor());$r=$this->getJson($this->personalUrl())->assertOk()->json('data.term_summary');$this->assertEquals(3,$r['earned_periods']);$this->assertEquals(6,$r['recorded_periods']);$this->assertEquals(50,$r['recorded_credit_percent']);$this->assertEquals(app(\App\Services\Attendance\AttendanceCalculationService::class)->weight('personal_leave')+app(\App\Services\Attendance\AttendanceCalculationService::class)->weight('absent'),$r['absence_score']);}
    public function test_draft_cancelled_future_wrong_group_excluded(): void
    {$this->record('absent',1,1,'draft');$this->record('absent',1,1,'cancelled');$this->record('absent',1,1,'submitted','2026-12-01');$this->record('absent',1,2);$this->actingAs($this->studentActor())->getJson($this->personalUrl())->assertOk()->assertJsonPath('data.term_summary.recorded_sessions',0)->assertJsonPath('data.term_summary.recorded_credit_percent',null);}
    public function test_advisor_scope_and_forged_group_ignored(): void
    {foreach([1,2] as $id)for($i=0;$i<3;$i++)$this->record('absent',$id,$id);$this->actingAs($this->advisorActor());$this->getJson($this->personalUrl(2))->assertForbidden();$this->getJson($this->riskUrl().'?group_id=2')->assertOk()->assertJsonPath('data.student_count',1)->assertJsonPath('data.groups.0.group_id',1)->assertJsonCount(1,'data.groups');}
    public function test_risk_counts_distinct_students_and_subject_pairs(): void
    {DB::table('subjects')->insert(['id'=>2,'subject_code'=>'S02','name_th'=>'Second','status'=>'active']);foreach([1,2] as $subject)for($i=0;$i<3;$i++)$this->record('absent',1,1,'submitted','2026-11-30',$subject);$this->record('absent',2,2);$this->actingAs($this->actor('admin',['robot.attendance-risk.view','robot.attendance-risk.view-all']))->getJson($this->riskUrl())->assertOk()->assertJsonPath('data.student_count',1)->assertJsonPath('data.student_subject_count',2);}
    public function test_revocation_and_public_api_denied(): void
    {$this->actingAs($this->studentActor());DB::table('robot_data_source_policies')->where('source_key','attendance')->update(['revision'=>3]);$this->getJson($this->personalUrl())->assertForbidden();$this->getJson('/api/robot/attendance')->assertNotFound();}
    public function test_mixed_role_does_not_expand_scope(): void
    {$u=$this->advisorActor();$u->assignRole(Role::findOrCreate('admin','web'));$u->givePermissionTo(Permission::findOrCreate('robot.attendance.view-all','web'));$this->actingAs($u)->getJson($this->personalUrl(2))->assertForbidden();}
    public function test_assembly_cross_student_denied(): void {$this->actingAs($this->studentActor())->getJson('/robot/internal/assembly/student/2')->assertForbidden();}
}
