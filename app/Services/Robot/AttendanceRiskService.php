<?php
namespace App\Services\Robot;
use App\Services\Attendance\AttendanceCalculationService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
final class AttendanceRiskService
{
    public function __construct(private RestrictedDataApprovalService $approval,private AttendanceReadQuery $query,private AttendanceCalculationService $calc) {}
    /** Scope is supplied only by trusted authorization code; null means explicitly authorized institution-wide access. */
    public function summarize(?array $groupIds,?Carbon $at=null): array
    {
        abort_unless($this->approval->approved('attendance_risk'),403);
        $day=($at??now('Asia/Bangkok'))->copy()->setTimezone('Asia/Bangkok');
        $base=['basis'=>'weighted_absence_per_student_subject','threshold'=>3,'date'=>$day->toDateString()];
        $term=$this->query->term();
        if(!$term || !$term->start_date || !$term->end_date) return $base+['status'=>'no_current_term'];
        $q=$this->query->records($term,$day)->whereIn('r.attendance_status',$this->calc->absenceStatuses());
        if($groupIds!==null) $q->whereIn('g.id',$groupIds);
        $score=$this->calc->absenceScoreSumSql('r.attendance_status');
        $risk=$q->select('r.student_id','s.subject_id','g.id as group_id','g.department_id')->selectRaw($score.' as absence_score')
            ->groupBy('r.student_id','s.subject_id','g.id','g.department_id')->havingRaw($score.' >= ?', [3]);
        $rows=DB::query()->fromSub($risk,'risk')->select('group_id','department_id')->selectRaw('COUNT(DISTINCT student_id) as student_count, COUNT(*) as student_subject_count')->groupBy('group_id','department_id')->orderBy('group_id')->get();
        $groups=$rows->map(fn($r)=>['group_id'=>(int)$r->group_id,'department_id'=>(int)$r->department_id,'student_count'=>(int)$r->student_count,'student_subject_count'=>(int)$r->student_subject_count])->all();
        return $base+['status'=>'ok','academic_term_id'=>(int)$term->id,'student_count'=>array_sum(array_column($groups,'student_count')),'student_subject_count'=>array_sum(array_column($groups,'student_subject_count')),'groups'=>$groups,'departments'=>$rows->groupBy('department_id')->map(fn($rs,$id)=>['department_id'=>(int)$id,'student_count'=>(int)$rs->sum('student_count'),'student_subject_count'=>(int)$rs->sum('student_subject_count')])->values()->all()];
    }
}
