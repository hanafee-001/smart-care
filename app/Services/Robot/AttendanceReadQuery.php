<?php
namespace App\Services\Robot;
use App\Models\AcademicTerm;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
final class AttendanceReadQuery
{
    public function term(): ?AcademicTerm
    {
        $terms=AcademicTerm::query()->where('is_current',true)->where('is_active',true)->limit(2)->get();
        return $terms->count()===1 ? $terms->first() : null;
    }
    public function records(AcademicTerm $term, Carbon $day)
    {
        return DB::table('attendance_records as r')->join('attendance_sessions as s','s.id','=','r.attendance_session_id')
            ->join('students as st','st.id','=','r.student_id')->join('student_groups as g','g.id','=','st.student_group_id')
            ->whereColumn('s.student_group_id','st.student_group_id')->where('st.is_active',true)->where('st.status','studying')
            ->where('g.is_active',true)->where('g.status','studying')->where('s.academic_term_id',$term->id)
            ->whereBetween('s.session_date',[$term->start_date->toDateString(), min($day->toDateString(),$term->end_date->toDateString())])
            ->where('s.status','!=','cancelled')->where(function($q){$q->whereNotNull('s.submitted_at')->orWhereIn('s.status',['submitted','locked']);});
    }
}
