<?php
namespace App\Services\Robot;
use App\Models\Student;
use App\Services\Attendance\AttendanceCalculationService;
use Carbon\Carbon;
final class PersonalAttendanceService
{
    public function __construct(private RestrictedDataApprovalService $approval,private AttendanceReadQuery $query,private AttendanceCalculationService $calc) {}
    public function forStudent(int $studentId,?Carbon $at=null): array
    {
        abort_unless($this->approval->approved('attendance'),403);
        $day=($at??now('Asia/Bangkok'))->copy()->setTimezone('Asia/Bangkok');
        $base=['basis'=>'submitted_recorded_attendance','date'=>$day->toDateString(),'timezone'=>'Asia/Bangkok'];
        if(!Student::query()->where('is_active',true)->where('status','studying')->find($studentId)) return $base+['status'=>'target_not_found'];
        $term=$this->query->term();
        if(!$term || !$term->start_date || !$term->end_date) return $base+['status'=>'no_current_term'];
        $rows=$this->query->records($term,$day)->where('r.student_id',$studentId)->join('subjects as sub','sub.id','=','s.subject_id')
            ->whereIn('r.attendance_status',array_keys($this->calc->attendanceStatuses()))
            ->select('s.subject_id','sub.subject_code','sub.name_th','s.session_date','s.period_start','s.period_end','r.attendance_status')->orderBy('s.session_date')->get();
        $subjects=[];$today=[];$total=$this->emptySummary();
        foreach($rows as $r){
            $periods=(int)$r->period_end-(int)$r->period_start+1;
            if($periods<1 || (int)$r->period_start<1) continue;
            $key=(int)$r->subject_id;
            if(!isset($subjects[$key])) $subjects[$key]=['subject_id'=>$key,'subject_code'=>$r->subject_code,'subject_name'=>$r->name_th]+$this->emptySummary();
            $this->add($subjects[$key],$r->attendance_status,$periods);$this->add($total,$r->attendance_status,$periods);
            if($r->session_date===$day->toDateString()) $today[]=['subject_code'=>$r->subject_code,'subject_name'=>$r->name_th,'period_start'=>(int)$r->period_start,'period_end'=>(int)$r->period_end,'status'=>$r->attendance_status];
        }
        return $base+['status'=>'ok','academic_term_id'=>(int)$term->id,'term_summary'=>$this->finish($total),'subjects'=>array_values(array_map(fn($s)=>$this->finish($s),$subjects)),'today'=>$today];
    }
    private function emptySummary(): array {return ['recorded_sessions'=>0,'recorded_periods'=>0,'earned_periods'=>0.0,'absence_score'=>0.0,'status_sessions'=>array_fill_keys(array_keys($this->calc->attendanceStatuses()),0),'status_periods'=>array_fill_keys(array_keys($this->calc->attendanceStatuses()),0)];}
    private function add(array &$s,string $status,int $p): void {$s['recorded_sessions']++;$s['recorded_periods']+=$p;$s['earned_periods']+=$this->calc->reportCredit($status,$p);$s['absence_score']+=$this->calc->weight($status);$s['status_sessions'][$status]++;$s['status_periods'][$status]+=$p;}
    private function finish(array $s): array {$s['earned_periods']=round($s['earned_periods'],2);$s['absence_score']=round($s['absence_score'],2);$s['recorded_credit_percent']=$s['recorded_periods']?round(100*$s['earned_periods']/$s['recorded_periods'],2):null;return $s;}
}
