<?php

namespace App\Services\Robot;

use App\Models\AcademicTerm;
use App\Models\MorningAssemblySession;
use App\Models\MorningAssemblyStudentExemption;
use App\Models\Student;
use App\Models\StudentGroup;
use App\Services\AcademicCalendarService;
use App\Services\Attendance\AttendanceCalculationService;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/** Internal only. The caller must establish identity and scope before using this service. */
final class PersonalAssemblyService
{
    private const STATUSES = ['present', 'late', 'personal_leave', 'sick_leave', 'absent', 'exempted'];

    public function __construct(
        private RestrictedDataApprovalService $approval,
        private AttendanceCalculationService $calculation,
        private AcademicCalendarService $calendar
    ) {}

    public function forStudent(int $studentId, ?Carbon $at = null): array
    {
        abort_unless($this->approval->approved('assembly'), 403);
        $day = ($at ?? now('Asia/Bangkok'))->copy()->setTimezone('Asia/Bangkok')->startOfDay();
        $date = $day->toDateString();
        $result = ['basis' => 'recorded_assembly', 'date' => $date, 'timezone' => 'Asia/Bangkok'];
        $student = Student::query()->where('is_active', true)->where('status', 'studying')->find($studentId);
        if (!$student) return $result + ['status' => 'target_not_found'];
        $group = StudentGroup::query()->where('is_active', true)->find($student->student_group_id);
        if (!$group) return $result + ['status' => 'target_not_found'];
        $terms = AcademicTerm::query()->where('is_current', true)->where('is_active', true)->limit(2)->get();
        if ($terms->isEmpty()) return $result + ['status' => 'no_current_term'];
        if ($terms->count() !== 1) return $result + ['status' => 'invalid_term'];
        $term = $terms->first();
        $weeks = $this->calculation->reportWeeksForGroup($group);
        if (!$term->start_date || !$term->end_date || $weeks < 1 || $weeks > 53) {
            return $result + ['status' => 'invalid_term'];
        }
        $start = Carbon::parse($term->start_date->toDateString(), 'Asia/Bangkok');
        $end = Carbon::parse($term->end_date->toDateString(), 'Asia/Bangkok');
        if ($end->lt($start)) return $result + ['status' => 'invalid_term'];
        $weekEnd = $start->copy()->addWeeks($weeks)->subDay();
        if ($weekEnd->lt($end)) $end = $weekEnd;
        $until = $day->lt($end) ? $day->copy() : $end->copy();
        $sessions = collect();
        if ($until->gte($start)) {
            $sessions = MorningAssemblySession::query()
                ->select('id', 'session_date', 'status')
                ->where('academic_term_id', $term->id)
                ->where('student_group_id', $group->id)
                ->whereBetween('session_date', [$start->toDateString(), $until->toDateString()])
                ->with(['records' => fn ($q) => $q->select('id', 'morning_assembly_session_id', 'status')->where('student_id', $studentId)])
                ->orderBy('session_date')->get();
        }
        $monthStart = $day->copy()->startOfMonth();
        $monthEnd = $day->copy()->endOfMonth()->startOfDay();
        $monthSessions = $sessions->filter(fn ($s) => $s->session_date->toDateString() >= $monthStart->toDateString() && $s->session_date->toDateString() <= $monthEnd->toDateString());
        $today = ['status' => 'outside_term', 'session_status' => null, 'basis' => 'none'];
        if ($day->gte($start) && $day->lte($end)) {
            $session = $sessions->first(fn ($s) => $s->session_date->toDateString() === $date);
            $record = $session?->records->first();
            if ($session?->status === 'cancelled') {
                $today = ['status' => 'cancelled', 'session_status' => 'cancelled', 'basis' => 'session'];
            } elseif ($record) {
                $today = ['status' => in_array($record->status, self::STATUSES, true) ? $record->status : 'unknown_status', 'session_status' => $session->status, 'basis' => 'record'];
            } elseif (!$this->calendar->getMorningAssemblyAvailability($term, $day)['morning_assembly_available']) {
                $today['status'] = 'non_school_day';
            } else {
                $exempt = MorningAssemblyStudentExemption::query()->where('academic_term_id', $term->id)
                    ->where('student_group_id', $group->id)->where('student_id', $studentId)
                    ->activeForDate($date)->exists();
                $today = ['status' => $exempt ? 'exempted' : 'not_recorded', 'session_status' => $session?->status, 'basis' => $exempt ? 'exemption' : 'none'];
            }
        }
        return $result + [
            'status' => 'ok', 'academic_term_id' => (int) $term->id,
            'term_start' => $start->toDateString(), 'assembly_end' => $end->toDateString(),
            'summary_until' => $until->gte($start) ? $until->toDateString() : null,
            'today' => $today, 'term_summary' => $this->summarize($sessions),
            'month' => $day->format('Y-m'), 'month_summary' => $this->summarize($monthSessions),
        ];
    }

    // Matches MorningAssemblyReportService::summaryCounts/completeSummary.
    // Do not infer absent or count exemption-only days as recorded results.
    private function summarize(Collection $sessions): array
    {
        $counts = array_fill_keys(self::STATUSES, 0);
        $draft = 0;
        foreach ($sessions as $session) {
            if ($session->status === 'cancelled') continue;
            foreach ($session->records as $record) {
                if (!in_array($record->status, self::STATUSES, true)) continue;
                $counts[$record->status]++;
                if ($session->status === 'draft') $draft++;
            }
        }
        $total = array_sum($counts) - $counts['exempted'];
        return $counts + [
            'total' => $total,
            'attendance_percent' => $total ? round(($counts['present'] + $counts['late']) / $total * 100, 1) : 0,
            'has_countable_records' => $total > 0,
            'draft_records' => $draft,
        ];
    }
}
