<?php

namespace App\Services\Robot;

use App\Models\AcademicTerm;
use App\Models\AcademicCalendarEvent;
use App\Models\ClassSchedule;
use App\Models\StudentGroup;
use App\Models\Teacher;
use App\Services\AcademicCalendarService;
use App\Support\SchoolPeriodTime;
use Carbon\Carbon;

/** Internal read service only. Caller authorization and scope are required before any API integration. */
final class TeacherScheduleService
{
    public function __construct(private RestrictedDataApprovalService $approval, private AcademicCalendarService $calendar) {}

    public function forTeacher(int $teacherId, ?Carbon $at = null): array
    {
        return $this->daily('teacher', $teacherId, $at);
    }

    public function forGroup(int $groupId, ?Carbon $at = null): array
    {
        return $this->daily('group', $groupId, $at);
    }

    private function daily(string $kind, int $id, ?Carbon $at): array
    {
        abort_unless($this->approval->approved('teacher_schedule'), 403);
        $at = ($at ? $at->copy() : Carbon::now('Asia/Bangkok'))->setTimezone('Asia/Bangkok');
        $result = ['basis'=>'scheduled_not_actual', 'date'=>$at->toDateString(), 'as_of'=>$at->toIso8601String(),
            'timezone'=>'Asia/Bangkok', 'status'=>'no_current_term', 'term_id'=>null, 'term_label'=>null,
            'current_period'=>null, 'daily'=>[], 'current'=>[], 'next'=>[], 'next_period'=>null,
            'scheduled_period_count'=>0, 'overlap_periods'=>[], 'invalid_rows'=>0];
        $target = $kind === 'teacher'
            ? Teacher::query()->where('is_active', true)->find($id)
            : StudentGroup::query()->where('is_active', true)->where('status', 'studying')->find($id);
        if (!$target) { $result['status']='target_not_found'; return $result; }
        $terms = AcademicTerm::query()->with('academicYear')->where('is_current', true)->where('is_active', true)->limit(2)->get();
        if ($terms->count() !== 1) { $result['status']=$terms->isEmpty() ? 'no_current_term' : 'ambiguous_term'; return $result; }
        $term = $terms->first();
        $result['term_id'] = $term->id;
        $result['term_label'] = $term->display_name;
        if (!$term->start_date || !$term->end_date) { $result['status']='term_dates_missing'; return $result; }
        if ($at->toDateString() < $term->start_date->toDateString() || $at->toDateString() > $term->end_date->toDateString()) {
            $result['status']='outside_term'; return $result;
        }
        // The existing calendar helper uses the first matching event; conflicting events must not be guessed.
        $events = AcademicCalendarEvent::query()->where('academic_term_id',$term->id)->whereDate('event_date',$at->toDateString())
            ->where('is_active',true)->where('affects_class_attendance',true)->get(['is_school_day']);
        if ($events->pluck('is_school_day')->unique()->count() > 1) { $result['status']='calendar_conflict'; return $result; }
        if (!$this->calendar->getClassAttendanceAvailability($term,$at)['class_attendance_available']) {
            $result['status']='non_school_day'; return $result;
        }
        $ranges = SchoolPeriodTime::periodRanges($term);
        if (end($ranges)['end'] > 1440) { $result['status']='invalid_period_config'; return $result; }
        $period = SchoolPeriodTime::currentPeriodNumber($at,$term);
        $result['current_period']=$period;
        $minutes=(int)$at->format('H')*60+(int)$at->format('i');
        $query=ClassSchedule::query()->with(['subject','teacher','studentGroups'])
            ->where('academic_term_id',$term->id)->where('day_of_week',$at->dayOfWeekIso)
            ->where('is_active',true)->where('status','active')
            ->whereHas('subject',fn($q)=>$q->where('status','active'))
            ->whereHas('teacher',fn($q)=>$q->where('is_active',true));
        if ($kind==='teacher') $query->where('teacher_id',$id);
        else $query->whereHas('studentGroups',fn($q)=>$q->where('student_groups.id',$id));
        $counts=[]; $future=[];
        foreach ($query->orderBy('period_start')->orderBy('id')->get() as $row) {
            $start=(int)$row->period_start; $end=(int)$row->period_end;
            if ($start<1 || $end<$start || $end>SchoolPeriodTime::DEFAULT_MAX_PERIODS) { $result['invalid_rows']++; continue; }
            $groups=$row->studentGroups->filter(fn($g)=>$g->is_active && $g->status==='studying' && ($kind==='teacher' || (int)$g->id===$id));
            if ($groups->isEmpty()) { $result['invalid_rows']++; continue; }
            $slots=array_values(array_filter($ranges,fn($r)=>$r['period'] >= $start && $r['period'] <= $end));
            $entry=['schedule_id'=>$row->id,'subject_code'=>$row->subject->subject_code,'subject_name'=>$row->subject->name_th,
                'teacher_id'=>$row->teacher_id,'teacher_name'=>$row->teacher->full_name,'room'=>$row->room,
                'period_start'=>$start,'period_end'=>$end,
                'start_time'=>SchoolPeriodTime::periodStartTime($start,$term),'end_time'=>SchoolPeriodTime::periodEndTime($end,$term),
                'periods'=>array_map(fn($slot)=>['period'=>$slot['period'],'start_time'=>SchoolPeriodTime::minutesToTime($slot['start']),'end_time'=>SchoolPeriodTime::minutesToTime($slot['end'])],$slots),
                'groups'=>$groups->map(fn($g)=>['id'=>$g->id,'code'=>$g->group_code])->values()->all()];
            $result['daily'][]=$entry;
            foreach ($slots as $slot) {
                $p=$slot['period']; $counts[$p]=($counts[$p]??0)+1;
                if ($p===$period) $result['current'][]=$entry;
                if ($slot['start']>$minutes && ($period===null || $p>$period)) $future[$p][]=$entry;
            }
        }
        ksort($future); ksort($counts);
        $result['scheduled_period_count']=count($counts);
        $result['overlap_periods']=array_keys(array_filter($counts,fn($n)=>$n>1));
        if ($future) { $result['next_period']=array_key_first($future); $result['next']=$future[$result['next_period']]; }
        $result['status']=$result['current'] ? 'scheduled_now' : (!$result['daily'] ? 'no_schedule' : ($period===null ? 'outside_period' : 'no_class_this_period'));
        // A withdrawal during the read must prevent returning the records.
        abort_unless($this->approval->approved('teacher_schedule'),403);
        return $result;
    }
}
