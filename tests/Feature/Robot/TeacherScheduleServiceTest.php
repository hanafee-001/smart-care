<?php

namespace Tests\Feature\Robot;

use App\Services\Robot\TeacherScheduleService;
use Carbon\Carbon;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class TeacherScheduleServiceTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        if (config('database.default') !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:' || DB::connection()->getDriverName() !== 'sqlite' || DB::connection()->getDatabaseName() !== ':memory:') {
            $this->markTestSkipped('Only isolated SQLite :memory: tests are permitted.');
        }
        Schema::create('users',function(Blueprint $t){$t->id();});
        DB::table('users')->insert(['id'=>1]);
        foreach (['create_robot_data_source_policies_table','create_robot_restricted_source_approvals_table'] as $suffix) {
            $files=glob(database_path('migrations/*_'.$suffix.'.php')) ?: [];
            $this->assertCount(1,$files); (require $files[0])->up();
        }
        Schema::create('academic_years',function(Blueprint $t){$t->id();$t->string('name_th');});
        Schema::create('academic_terms',function(Blueprint $t){$t->id();$t->unsignedBigInteger('academic_year_id');$t->integer('term');$t->date('start_date')->nullable();$t->date('end_date')->nullable();$t->string('period_start_time')->nullable();$t->integer('period_duration_minutes');$t->boolean('is_current');$t->boolean('is_active');});
        Schema::create('academic_calendar_events',function(Blueprint $t){$t->id();$t->unsignedBigInteger('academic_term_id');$t->date('event_date');$t->boolean('is_school_day');$t->boolean('affects_class_attendance');$t->boolean('is_active');});
        Schema::create('teachers',function(Blueprint $t){$t->id();$t->string('prefix');$t->string('first_name');$t->string('last_name');$t->string('citizen_id');$t->boolean('is_active');});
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
    private function scheduleTime(string $time='09:00',string $date='2026-11-30'): Carbon {return Carbon::parse($date.' '.$time,'Asia/Bangkok');}
    private function read(string $time='09:00',string $date='2026-11-30'): array {return app(TeacherScheduleService::class)->forTeacher(1,$this->scheduleTime($time,$date));}
    public function test_current_and_next_period_and_allowlist(): void
    { $this->add();$this->add(3,3);$r=$this->read();$this->assertSame('scheduled_now',$r['status']);$this->assertSame(1,$r['current_period']);$this->assertSame(2,$r['next_period']);$this->assertCount(2,$r['daily']);$this->assertSame(3,$r['scheduled_period_count']);$this->assertStringNotContainsString('PRIVATE-FIXTURE',json_encode($r)); }
    public function test_lunch_break_is_not_a_current_class_even_if_schedule_spans_it(): void
    { $this->add(4,5);$r=$this->read('12:45');$this->assertNull($r['current_period']);$this->assertSame([],$r['current']);$this->assertSame(5,$r['next_period']); }
    public function test_exact_boundary_uses_next_period(): void
    { $this->add(1,1);$this->add(2,2);$r=$this->read('09:30');$this->assertSame(2,$r['current_period']);$this->assertSame(2,$r['current'][0]['period_start']); }
    public function test_custom_term_time_and_timezone(): void
    { DB::table('academic_terms')->update(['period_start_time'=>'08:00','period_duration_minutes'=>45]);$this->add(2,2);$r=app(TeacherScheduleService::class)->forTeacher(1,Carbon::parse('2026-11-30 02:00','UTC'));$this->assertSame(2,$r['current_period']);$this->assertSame('08:45',$r['current'][0]['start_time']); }
    public function test_group_query_filters_other_groups_and_inactive_rows(): void
    { $id=$this->add(1,1,1,1);DB::table('class_schedule_student_groups')->insert(['class_schedule_id'=>$id,'student_group_id'=>2]);$this->add(2,2,2,2);$this->add(3,3,1,1,['is_active'=>false]);$r=app(TeacherScheduleService::class)->forGroup(1,$this->scheduleTime());$this->assertCount(1,$r['daily']);$this->assertSame([['id'=>1,'code'=>'G1']],$r['daily'][0]['groups']); }
    public function test_holiday_and_weekend(): void
    { $this->add();DB::table('academic_calendar_events')->insert(['academic_term_id'=>1,'event_date'=>'2026-11-30','is_school_day'=>false,'affects_class_attendance'=>true,'is_active'=>true]);$this->assertSame('non_school_day',$this->read()['status']);$this->assertSame('non_school_day',$this->read('09:00','2026-11-29')['status']); }
    public function test_outside_term_and_missing_target(): void
    { $this->assertSame('outside_term',$this->read('09:00','2026-10-01')['status']);$this->assertSame('target_not_found',app(TeacherScheduleService::class)->forTeacher(999,$this->scheduleTime())['status']); }
    public function test_no_schedule_and_after_hours(): void
    { $this->assertSame('no_schedule',$this->read()['status']);$this->add();$r=$this->read('18:00');$this->assertSame('outside_period',$r['status']);$this->assertSame([],$r['next']); }
    public function test_overlap_and_invalid_period_are_reported(): void
    { $this->add(1,2);$this->add(1,1);$this->add(9,9);$r=$this->read();$this->assertCount(2,$r['current']);$this->assertSame([1],$r['overlap_periods']);$this->assertSame(1,$r['invalid_rows']); }
    public function test_revoked_policy_blocks_internal_read(): void
    { DB::table('robot_data_source_policies')->update(['revision'=>3]);try { $this->read(); $this->fail('Expected denied read'); } catch (HttpException $e) { $this->assertSame(403,$e->getStatusCode()); } }
    public function test_no_current_term(): void
    { DB::table('academic_terms')->update(['is_current'=>false]);$this->assertSame('no_current_term',$this->read()['status']); }
    public function test_live_room_change_and_teacher_scope_filter(): void
    { $id=$this->add();$this->add(1,1,2,2);$this->assertCount(1,$this->read()['daily']);DB::table('class_schedules')->where('id',$id)->update(['room'=>'R2']);$this->assertSame('R2',$this->read()['current'][0]['room']); }
}
