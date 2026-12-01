<?php

namespace App\Services\Dashboard;

use App\Support\SchoolPeriodTime;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class TeacherDashboardService
{
    public function get($user, array $scope): array
    {
        $teacher = $user->teacher;

        if (!$teacher) {
            return [
                'dashboard_type' => 'teacher',
                'message' => 'ยังไม่พบข้อมูลครูที่ผูกกับบัญชีผู้ใช้นี้',
            ];
        }

        $today = now()->toDateString();
        $dayOfWeek = $this->dayOfWeekKey(now());

        $todaySchedules = $this->todaySchedules($teacher->id, $dayOfWeek);
        $scheduleIds = $todaySchedules->pluck('id');

        $todaySessions = DB::table('attendance_sessions')
            ->whereDate('session_date', $today)
            ->whereIn('class_schedule_id', $scheduleIds)
            ->get();

        $submittedCount = $todaySessions
            ->where('status', 'submitted')
            ->count();

        return [
            'dashboard_type' => 'teacher',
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
                'today_schedules' => $todaySchedules->count(),
                'submitted_sessions' => $submittedCount,
                'pending_sessions' => max($todaySchedules->count() - $submittedCount, 0),
                'advisor_risk_students' => $this->advisorRiskStudentsCount($teacher->id),
            ],
            'current_schedule' => $this->currentSchedule($todaySchedules),
            'today_schedules' => $todaySchedules->values(),
            'pending_attendance' => $this->pendingAttendance($todaySchedules, $todaySessions),
            'risk_students' => $this->advisorRiskStudents($teacher->id),
        ];
    }

    private function todaySchedules(int $teacherId, int $dayOfWeek)
    {
        return DB::table('class_schedules')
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
            ->where('class_schedules.teacher_id', $teacherId)
            ->where('class_schedules.day_of_week', $dayOfWeek)
            ->where('class_schedules.is_active', true)
            ->groupBy(
                'class_schedules.id',
                'class_schedules.subject_id',
                'class_schedules.period_start',
                'class_schedules.period_end',
                'subjects.subject_code',
                'subjects.name_th'
            )
            ->orderBy('class_schedules.period_start')
            ->select([
                'class_schedules.id',
                'class_schedules.subject_id',
                'class_schedules.period_start',
                'class_schedules.period_end',
                'subjects.subject_code as subject_code',
                'subjects.name_th as subject_name',
                DB::raw("
                    GROUP_CONCAT(
                        DISTINCT student_groups.group_code
                        SEPARATOR ', '
                    ) as group_names
                "),
            ])
            ->get()
            ->map(function ($item) {
                $item->period_label = "คาบ {$item->period_start}-{$item->period_end}";
                $item->group_names = $item->group_names ?: '-';

                return $item;
            });
    }

    private function currentSchedule($schedules)
    {
        if ($schedules->isEmpty()) {
            return null;
        }

        $now = now(config('app.timezone', 'Asia/Bangkok'));

        $currentPeriod = SchoolPeriodTime::currentPeriodNumber($now);

        if ($currentPeriod) {
            $currentSchedule = $schedules->first(function ($schedule) use ($currentPeriod) {
                return (int) $schedule->period_start <= $currentPeriod
                    && (int) $schedule->period_end >= $currentPeriod;
            });

            if ($currentSchedule) {
                return $currentSchedule;
            }
        }

        $nextPeriod = SchoolPeriodTime::nextPeriodNumber($now);

        if ($nextPeriod) {
            $nextSchedule = $schedules->first(function ($schedule) use ($nextPeriod) {
                return (int) $schedule->period_start >= $nextPeriod;
            });

            if ($nextSchedule) {
                return $nextSchedule;
            }
        }

        return null;
    }

    private function pendingAttendance($schedules, $sessions)
    {
        $submittedScheduleIds = $sessions
            ->where('status', 'submitted')
            ->pluck('class_schedule_id')
            ->unique();

        return $schedules
            ->filter(fn($schedule) => !$submittedScheduleIds->contains($schedule->id))
            ->values();
    }

    private function advisorRiskStudentsCount(int $teacherId): int
    {
        return $this->advisorRiskStudents($teacherId)->count();
    }

    private function advisorRiskStudents(int $teacherId)
    {
        $groupIds = DB::table('student_group_advisors')
            ->where('teacher_id', $teacherId)
            ->pluck('student_group_id');

        if ($groupIds->isEmpty()) {
            return collect();
        }

        $fromDate = now()->subDays(30)->toDateString();

        return DB::table('students')
            ->join('student_groups', 'student_groups.id', '=', 'students.student_group_id')
            ->leftJoin('attendance_records', 'attendance_records.student_id', '=', 'students.id')
            ->leftJoin('attendance_sessions', function ($join) use ($fromDate) {
                $join->on('attendance_sessions.id', '=', 'attendance_records.attendance_session_id')
                    ->whereDate('attendance_sessions.session_date', '>=', $fromDate);
            })
            ->whereIn('students.student_group_id', $groupIds)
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
            ->limit(10)
            ->get();
    }

    private function dayOfWeekKey(Carbon $date): int
    {
        return $date->dayOfWeekIso;
    }
}
