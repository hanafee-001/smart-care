<?php

namespace Tests\Feature\Robot;

use App\Services\Robot\PersonalAssemblyService;
use Carbon\Carbon;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class PersonalAssemblyServiceTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        if (config('database.default') !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:' || DB::connection()->getDriverName() !== 'sqlite' || DB::connection()->getDatabaseName() !== ':memory:') {
            $this->markTestSkipped('Only isolated SQLite :memory: tests are permitted.');
        }
        Schema::create('users', fn (Blueprint $t) => $t->id());
        DB::table('users')->insert(['id'=>1]);
        foreach (['create_robot_data_source_policies_table','create_robot_restricted_source_approvals_table'] as $suffix) {
            $files = glob(database_path('migrations/*_'.$suffix.'.php')) ?: [];
            $this->assertCount(1, $files);
            (require $files[0])->up();
        }
        Schema::create('academic_terms', function (Blueprint $t) {
            $t->id(); $t->date('start_date'); $t->date('end_date'); $t->boolean('is_current'); $t->boolean('is_active');
        });
        Schema::create('student_groups', function (Blueprint $t) {
            $t->id(); $t->integer('education_level_id'); $t->boolean('is_active');
        });
        Schema::create('students', function (Blueprint $t) {
            $t->id(); $t->integer('student_group_id'); $t->boolean('is_active'); $t->string('status'); $t->string('citizen_id');
        });
        Schema::create('morning_assembly_sessions', function (Blueprint $t) {
            $t->id(); $t->integer('academic_term_id'); $t->integer('student_group_id'); $t->date('session_date'); $t->string('status');
        });
        Schema::create('morning_assembly_records', function (Blueprint $t) {
            $t->id(); $t->integer('morning_assembly_session_id'); $t->integer('student_id'); $t->string('status')->nullable(); $t->string('remark');
        });
        Schema::create('morning_assembly_student_exemptions', function (Blueprint $t) {
            $t->id(); $t->integer('academic_term_id'); $t->integer('student_group_id'); $t->integer('student_id'); $t->date('start_date')->nullable(); $t->date('end_date')->nullable(); $t->boolean('is_active'); $t->string('reason');
        });
        Schema::create('academic_calendar_events', function (Blueprint $t) {
            $t->id(); $t->integer('academic_term_id'); $t->date('event_date'); $t->boolean('is_active'); $t->boolean('is_school_day'); $t->boolean('affects_morning_assembly');
        });
        config(['smartcare.attendance.default_report_weeks'=>17,'smartcare.attendance.report_weeks_by_education_level'=>[2=>15]]);
        DB::table('academic_terms')->insert(['id'=>1,'start_date'=>'2026-11-02','end_date'=>'2027-03-31','is_current'=>true,'is_active'=>true]);
        DB::table('student_groups')->insert(['id'=>1,'education_level_id'=>2,'is_active'=>true]);
        foreach ([1,2] as $id) DB::table('students')->insert(['id'=>$id,'student_group_id'=>1,'is_active'=>true,'status'=>'studying','citizen_id'=>'PRIVATE-FIXTURE']);
        DB::table('robot_data_source_policies')->insert(['source_key'=>'assembly','requested'=>true,'revision'=>1,'created_at'=>now(),'updated_at'=>now()]);
        DB::table('robot_restricted_source_approvals')->insert(['source_key'=>'assembly','policy_revision'=>1,'contract_version'=>1,'approved_by'=>1,'approved_at'=>now()->subMinute()]);
    }

    private function readAssembly(string $date = '2026-12-02', int $student = 1): array
    {
        return app(PersonalAssemblyService::class)->forStudent($student, Carbon::parse($date.' 09:00', 'Asia/Bangkok'));
    }

    private function addRecord(string $date, ?string $status, string $sessionStatus='submitted', int $student=1, int $group=1, int $term=1): int
    {
        $id = DB::table('morning_assembly_sessions')->insertGetId(['academic_term_id'=>$term,'student_group_id'=>$group,'session_date'=>$date,'status'=>$sessionStatus]);
        return DB::table('morning_assembly_records')->insertGetId(['morning_assembly_session_id'=>$id,'student_id'=>$student,'status'=>$status,'remark'=>'PRIVATE-FIXTURE']);
    }

    public function test_term_and_month_counts_follow_recorded_status_formula(): void
    {
        foreach (['2026-11-30'=>'present','2026-12-01'=>'late','2026-12-02'=>'absent','2026-11-27'=>'personal_leave','2026-11-26'=>'sick_leave','2026-11-25'=>'exempted'] as $date=>$status) $this->addRecord($date,$status);
        $r=$this->readAssembly(); $s=$r['term_summary'];
        foreach (['present','late','absent','personal_leave','sick_leave','exempted'] as $status) $this->assertSame(1,$s[$status]);
        $this->assertSame(5,$s['total']); $this->assertEquals(40,$s['attendance_percent']);
        $this->assertSame(2,$r['month_summary']['total']); $this->assertEquals(50,$r['month_summary']['attendance_percent']);
        $this->assertSame('absent',$r['today']['status']);
    }
    public function test_draft_is_counted_and_identified(): void
    { $this->addRecord('2026-12-02','present','draft'); $r=$this->readAssembly(); $this->assertSame(1,$r['term_summary']['draft_records']); $this->assertSame('draft',$r['today']['session_status']); }
    public function test_cancelled_is_not_counted(): void
    { $this->addRecord('2026-12-02','absent','cancelled'); $r=$this->readAssembly(); $this->assertSame(0,$r['term_summary']['absent']); $this->assertSame('cancelled',$r['today']['status']); }
    public function test_missing_and_unknown_are_not_absence(): void
    { $this->addRecord('2026-12-01','unknown'); $r=$this->readAssembly(); $this->assertSame('not_recorded',$r['today']['status']); $this->assertSame(0,$r['term_summary']['total']); $this->assertFalse($r['term_summary']['has_countable_records']); }
    public function test_exemption_without_record_is_today_only(): void
    { DB::table('morning_assembly_student_exemptions')->insert(['academic_term_id'=>1,'student_group_id'=>1,'student_id'=>1,'start_date'=>null,'end_date'=>null,'is_active'=>true,'reason'=>'PRIVATE-FIXTURE']); $r=$this->readAssembly(); $this->assertSame('exempted',$r['today']['status']); $this->assertSame('exemption',$r['today']['basis']); $this->assertSame(0,$r['term_summary']['exempted']); $this->assertStringNotContainsString('PRIVATE-FIXTURE',json_encode($r)); }
    public function test_weekend_and_calendar_holiday(): void
    { $this->assertSame('non_school_day',$this->readAssembly('2026-12-05')['today']['status']); DB::table('academic_calendar_events')->insert(['academic_term_id'=>1,'event_date'=>'2026-12-02','is_active'=>true,'is_school_day'=>false,'affects_morning_assembly'=>true]); $this->assertSame('non_school_day',$this->readAssembly()['today']['status']); }
    public function test_scope_and_future_rows_excluded_and_no_private_fields(): void
    { $this->addRecord('2026-12-02','present'); $this->addRecord('2026-12-01','absent','submitted',2); $this->addRecord('2026-11-30','absent','submitted',1,2); $this->addRecord('2026-11-29','absent','submitted',1,1,2); $this->addRecord('2026-12-03','absent'); $r=$this->readAssembly(); $this->assertSame(1,$r['term_summary']['total']); $this->assertSame(0,$r['term_summary']['absent']); $this->assertStringNotContainsString('PRIVATE-FIXTURE',json_encode($r)); }
    public function test_term_boundaries_and_level_week_limit(): void
    { $this->addRecord('2027-02-15','absent'); $r=$this->readAssembly('2027-02-15'); $this->assertSame('2027-02-14',$r['assembly_end']); $this->assertSame('outside_term',$r['today']['status']); $this->assertSame(0,$r['term_summary']['total']); $this->assertNull($this->readAssembly('2026-11-01')['summary_until']); }
    public function test_inactive_student_and_missing_term(): void
    { DB::table('students')->where('id',2)->update(['is_active'=>false]); $this->assertSame('target_not_found',$this->readAssembly('2026-12-02',2)['status']); DB::table('academic_terms')->update(['is_current'=>false]); $this->assertSame('no_current_term',$this->readAssembly()['status']); }
    public function test_live_updates_and_revocation(): void
    { $id=$this->addRecord('2026-12-02','present'); $this->assertSame('present',$this->readAssembly()['today']['status']); DB::table('morning_assembly_records')->where('id',$id)->update(['status'=>'late']); $this->assertSame('late',$this->readAssembly()['today']['status']); DB::table('robot_data_source_policies')->update(['revision'=>2]); try { $this->readAssembly(); $this->fail('Expected denial'); } catch (HttpException $e) { $this->assertSame(403,$e->getStatusCode()); } }
}
