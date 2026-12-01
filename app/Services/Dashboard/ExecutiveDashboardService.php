<?php

namespace App\Services\Dashboard;

use Illuminate\Support\Facades\DB;

class ExecutiveDashboardService
{
    public function get($user, array $scope): array
    {
        $today = now()->toDateString();
        $fromDate = now()->subDays(30)->toDateString();

        return [
            'dashboard_type' => 'executive',
            'scope' => $scope,
            'user' => [
                'name' => $user->name,
                'role_name_th' => $user->role_name_th,
            ],
            'today' => [
                'date' => $today,
                'date_th' => now()->locale('th')->translatedFormat('j F Y'),
            ],
            'stats' => [
                'total_students' => $this->totalStudents(),
                'present_today' => $this->attendanceCount($today, 'present'),
                'late_today' => $this->attendanceCount($today, 'late'),
                'absent_today' => $this->attendanceCount($today, 'absent'),
                'leave_today' => $this->leaveCount($today),
                'pending_attendance' => $this->pendingAttendanceCount($today),
                'risk_students' => $this->riskStudentsCount($fromDate),
            ],
            'top_risk_students' => $this->topRiskStudents($fromDate),
            'risk_groups' => $this->riskGroups($fromDate),
            'department_summary' => $this->departmentSummary($today),
            'pending_attendance' => $this->pendingAttendanceList($today),
        ];
    }

    private function totalStudents(): int
    {
        return DB::table('students')
            ->where('status', 'studying')
            ->where('is_active', true)
            ->count();
    }

    private function attendanceCount(string $date, string $status): int
    {
        return DB::table('attendance_records')
            ->join(
                'attendance_sessions',
                'attendance_sessions.id',
                '=',
                'attendance_records.attendance_session_id'
            )
            ->whereDate('attendance_sessions.session_date', $date)
            ->where('attendance_records.attendance_status', $status)
            ->count();
    }

    private function leaveCount(string $date): int
    {
        return DB::table('attendance_records')
            ->join(
                'attendance_sessions',
                'attendance_sessions.id',
                '=',
                'attendance_records.attendance_session_id'
            )
            ->whereDate('attendance_sessions.session_date', $date)
            ->whereIn('attendance_records.attendance_status', [
                'personal_leave',
                'sick_leave',
            ])
            ->count();
    }

    private function pendingAttendanceCount(string $date): int
    {
        $dayOfWeek = $this->dayOfWeekKey(now());

        $scheduleCount = DB::table('class_schedules')
            ->where('day_of_week', $dayOfWeek)
            ->where('is_active', true)
            ->count();

        $submittedCount = DB::table('attendance_sessions')
            ->whereDate('session_date', $date)
            ->where('status', 'submitted')
            ->count();

        return max($scheduleCount - $submittedCount, 0);
    }

    private function pendingAttendanceList(string $date)
    {
        $dayOfWeek = $this->dayOfWeekKey(now());

        $submittedScheduleIds = DB::table('attendance_sessions')
            ->whereDate('session_date', $date)
            ->where('status', 'submitted')
            ->pluck('class_schedule_id');

        return DB::table('class_schedules')
            ->leftJoin('teachers', 'teachers.id', '=', 'class_schedules.teacher_id')
            ->leftJoin('subjects', 'subjects.id', '=', 'class_schedules.subject_id')
            ->leftJoin(
                'class_schedule_student_groups',
                'class_schedule_student_groups.class_schedule_id',
                '=',
                'class_schedules.id'
            )
            ->leftJoin(
                'student_groups',
                'student_groups.id',
                '=',
                'class_schedule_student_groups.student_group_id'
            )
            ->where('class_schedules.day_of_week', $dayOfWeek)
            ->where('class_schedules.is_active', true)
            ->whereNotIn('class_schedules.id', $submittedScheduleIds)
            ->groupBy(
                'class_schedules.id',
                'class_schedules.period_start',
                'class_schedules.period_end',
                'subjects.subject_code',
                'subjects.name_th',
                'teachers.prefix',
                'teachers.first_name',
                'teachers.last_name'
            )
            ->orderBy('class_schedules.period_start')
            ->select([
                'class_schedules.id',
                'class_schedules.period_start',
                'class_schedules.period_end',
                'subjects.subject_code as subject_code',
                'subjects.name_th as subject_name',
                DB::raw("CONCAT(teachers.prefix, teachers.first_name, ' ', teachers.last_name) as teacher_name"),
                DB::raw("
                    GROUP_CONCAT(
                        DISTINCT student_groups.group_code
                        SEPARATOR ', '
                    ) as group_names
                "),
            ])
            ->limit(20)
            ->get()
            ->map(function ($item) {
                $item->period_label = "คาบ {$item->period_start}-{$item->period_end}";
                $item->group_names = $item->group_names ?: '-';

                return $item;
            });
    }

    private function riskStudentsCount(string $fromDate): int
    {
        return $this->topRiskStudents($fromDate, 999999)->count();
    }

    private function topRiskStudents(string $fromDate, int $limit = 10)
    {
        return DB::table('students')
            ->join('student_groups', 'student_groups.id', '=', 'students.student_group_id')
            ->leftJoin('attendance_records', 'attendance_records.student_id', '=', 'students.id')
            ->leftJoin('attendance_sessions', function ($join) use ($fromDate) {
                $join->on('attendance_sessions.id', '=', 'attendance_records.attendance_session_id')
                    ->whereDate('attendance_sessions.session_date', '>=', $fromDate);
            })
            ->where('students.status', 'studying')
            ->select([
                'students.id',
                'students.student_code',
                DB::raw("CONCAT(students.prefix, students.first_name, ' ', students.last_name) as full_name"),
                'student_groups.group_code',
                DB::raw("SUM(CASE WHEN attendance_records.attendance_status = 'absent' THEN 1 ELSE 0 END) as absent_count"),
                DB::raw("SUM(CASE WHEN attendance_records.attendance_status = 'late' THEN 1 ELSE 0 END) as late_count"),
            ])
            ->groupBy(
                'students.id',
                'students.student_code',
                'students.prefix',
                'students.first_name',
                'students.last_name',
                'student_groups.group_code'
            )
            ->havingRaw('absent_count >= 3 OR late_count >= 5')
            ->orderByDesc('absent_count')
            ->limit($limit)
            ->get();
    }

    private function riskGroups(string $fromDate)
    {
        return DB::table('student_groups')
            ->join('students', 'students.student_group_id', '=', 'student_groups.id')
            ->leftJoin('attendance_records', 'attendance_records.student_id', '=', 'students.id')
            ->leftJoin('attendance_sessions', function ($join) use ($fromDate) {
                $join->on('attendance_sessions.id', '=', 'attendance_records.attendance_session_id')
                    ->whereDate('attendance_sessions.session_date', '>=', $fromDate);
            })
            ->where('students.status', 'studying')
            ->select([
                'student_groups.id',
                'student_groups.group_code',
                DB::raw("COUNT(DISTINCT students.id) as student_count"),
                DB::raw("SUM(CASE WHEN attendance_records.attendance_status = 'absent' THEN 1 ELSE 0 END) as absent_count"),
                DB::raw("SUM(CASE WHEN attendance_records.attendance_status = 'late' THEN 1 ELSE 0 END) as late_count"),
            ])
            ->groupBy('student_groups.id', 'student_groups.group_code')
            ->orderByDesc('absent_count')
            ->limit(10)
            ->get();
    }

    private function departmentSummary(string $date)
    {
        return DB::table('departments')
            ->leftJoin('student_groups', 'student_groups.department_id', '=', 'departments.id')
            ->leftJoin('students', 'students.student_group_id', '=', 'student_groups.id')
            ->leftJoin('attendance_records', 'attendance_records.student_id', '=', 'students.id')
            ->leftJoin('attendance_sessions', function ($join) use ($date) {
                $join->on('attendance_sessions.id', '=', 'attendance_records.attendance_session_id')
                    ->whereDate('attendance_sessions.session_date', $date);
            })
            ->select([
                'departments.id',
                'departments.name_th',
                DB::raw("COUNT(DISTINCT students.id) as student_count"),
                DB::raw("SUM(CASE WHEN attendance_records.attendance_status = 'present' THEN 1 ELSE 0 END) as present_count"),
                DB::raw("SUM(CASE WHEN attendance_records.attendance_status = 'absent' THEN 1 ELSE 0 END) as absent_count"),
                DB::raw("SUM(CASE WHEN attendance_records.attendance_status = 'late' THEN 1 ELSE 0 END) as late_count"),
            ])
            ->groupBy('departments.id', 'departments.name_th')
            ->orderBy('departments.name_th')
            ->get();
    }

    private function dayOfWeekKey($date): int
    {
        return $date->dayOfWeekIso;
    }
}
