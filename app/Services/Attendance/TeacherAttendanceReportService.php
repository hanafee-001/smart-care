<?php

namespace App\Services\Attendance;

use App\Models\AcademicTerm;
use App\Models\AttendanceRecord;
use App\Models\AttendanceSession;
use App\Models\ClassSchedule;
use App\Models\Student;
use App\Models\StudentGroup;
use App\Support\ThaiDate;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;

class TeacherAttendanceReportService
{
    public function __construct(
        private AttendanceCalculationService $attendanceCalculationService
    ) {
    }
    public function overview(User $user): array
    {
        abort_unless(
            $user->isTeacher() && $user->teacher,
            403,
            'บัญชีนี้ไม่ใช่บัญชีครู หรือยังไม่ได้ผูกข้อมูลครู'
        );

        $term = AcademicTerm::query()
            ->with('academicYear')
            ->where('is_current', true)
            ->where('is_active', true)
            ->first();

        abort_unless($term, 404, 'ไม่พบภาคเรียนปัจจุบัน');

        $teacherId = $user->teacher->id;

        $rows = DB::table('class_schedules')
            ->join('subjects', 'subjects.id', '=', 'class_schedules.subject_id')
            ->join(
                'class_schedule_student_groups',
                'class_schedule_student_groups.class_schedule_id',
                '=',
                'class_schedules.id'
            )
            ->join(
                'student_groups',
                'student_groups.id',
                '=',
                'class_schedule_student_groups.student_group_id'
            )
            ->leftJoin('education_levels', 'education_levels.id', '=', 'student_groups.education_level_id')
            ->leftJoin('programs', 'programs.id', '=', 'student_groups.program_id')
            ->leftJoin('departments', 'departments.id', '=', 'student_groups.department_id')
            ->where('class_schedules.academic_term_id', $term->id)
            ->where('class_schedules.teacher_id', $teacherId)
            ->where('class_schedules.is_active', true)
            ->where('student_groups.status', 'studying')
            ->select([
                'subjects.id as subject_id',
                'subjects.subject_code',
                'subjects.name_th as subject_name_th',
                'subjects.name_en as subject_name_en',

                'student_groups.id as student_group_id',
                'student_groups.group_code',
                'student_groups.room',
                'student_groups.education_level_id',
                'student_groups.program_id',
                'student_groups.department_id',

                'education_levels.short_name_th as education_level_short_name_th',
                'programs.short_name_th as program_short_name_th',
                'departments.short_name_th as department_short_name_th',

                'class_schedules.id as class_schedule_id',
                'class_schedules.day_of_week',
                'class_schedules.period_start',
                'class_schedules.period_end',
            ])
            ->orderBy('subjects.subject_code')
            ->orderBy('student_groups.education_level_id')
            ->orderBy('student_groups.group_code')
            ->orderBy('class_schedules.day_of_week')
            ->orderBy('class_schedules.period_start')
            ->get();

        $subjects = $rows
            ->groupBy('subject_id')
            ->map(function ($subjectRows) {
                $first = $subjectRows->first();

                $groups = $subjectRows
                    ->groupBy('student_group_id')
                    ->map(function ($groupRows) {
                        $firstGroup = $groupRows->first();

                        return [
                            'id' => (int) $firstGroup->student_group_id,
                            'student_group_id' => (int) $firstGroup->student_group_id,
                            'group_code' => $firstGroup->group_code,
                            'label' => $this->groupLabel($firstGroup),
                            'education_level_id' => (int) $firstGroup->education_level_id,
                            'class_schedule_ids' => $groupRows
                                ->pluck('class_schedule_id')
                                ->map(fn($id) => (int) $id)
                                ->unique()
                                ->values(),
                            'weekly_schedules' => $groupRows
                                ->map(function ($row) {
                                    return [
                                        'id' => (int) $row->class_schedule_id,
                                        'day_of_week' => (int) $row->day_of_week,
                                        'period_start' => (int) $row->period_start,
                                        'period_end' => (int) $row->period_end,
                                        'period_count' => ((int) $row->period_end - (int) $row->period_start) + 1,
                                        'period_label' => "คาบ {$row->period_start}-{$row->period_end}",
                                    ];
                                })
                                ->sortBy([
                                    ['day_of_week', 'asc'],
                                    ['period_start', 'asc'],
                                ])
                                ->values(),
                        ];
                    })
                    ->values();

                return [
                    'id' => (int) $first->subject_id,
                    'subject_id' => (int) $first->subject_id,
                    'subject_code' => $first->subject_code,
                    'name_th' => $first->subject_name_th,
                    'name_en' => $first->subject_name_en,
                    'label' => trim(($first->subject_code ? "{$first->subject_code} " : '') . $first->subject_name_th),
                    'groups' => $groups,
                ];
            })
            ->values();

        return [
            'term' => [
                'id' => $term->id,
                'academic_year_id' => $term->academic_year_id,
                'term_no' => $term->term_no ?? $term->term ?? null,
                'start_date' => optional($term->start_date)->toDateString(),
                'end_date' => optional($term->end_date)->toDateString(),
                'label' => $this->termLabel($term),
            ],
            'subjects' => $subjects,
        ];
    }

    public function exportDataset(User $user, array $subjectIds): array
    {
        $overview = $this->overview($user);

        $selectedSubjectIds = collect($subjectIds)
            ->map(fn ($id) => (int) $id)
            ->filter()
            ->unique()
            ->values();

        abort_if(
            $selectedSubjectIds->isEmpty(),
            422,
            'กรุณาเลือกรายวิชาที่ต้องการดาวน์โหลดอย่างน้อย 1 วิชา'
        );

        $availableSubjects = collect($overview['subjects'])
            ->keyBy(fn (array $subject) => (int) $subject['id']);

        $unauthorizedSubjectIds = $selectedSubjectIds
            ->reject(fn (int $subjectId) => $availableSubjects->has($subjectId))
            ->values();

        abort_if(
            $unauthorizedSubjectIds->isNotEmpty(),
            403,
            'พบรายวิชาที่ไม่มีสิทธิ์เข้าถึง'
        );

        $subjects = collect($overview['subjects'])
            ->filter(fn (array $subject) => $selectedSubjectIds->contains((int) $subject['id']))
            ->map(function (array $subject) use ($user) {
                $groups = collect($subject['groups'] ?? [])
                    ->map(function (array $group) use ($user, $subject) {
                        return [
                            'overview' => $group,
                            'report' => $this->summary(
                                $user,
                                (int) $subject['id'],
                                (int) $group['id']
                            ),
                        ];
                    })
                    ->values()
                    ->all();

                return [
                    'overview' => $subject,
                    'groups' => $groups,
                ];
            })
            ->values()
            ->all();

        return [
            'term' => $overview['term'],
            'subjects' => $subjects,
        ];
    }

    private function groupLabel($row): string
    {
        $level = $row->education_level_short_name_th ?: '';
        $program = $row->program_short_name_th ?: $row->department_short_name_th ?: '';
        $room = $row->room ? "/{$row->room}" : '';

        $label = trim("{$level}{$room} {$program}");

        return $label ?: ($row->group_code ?: "กลุ่ม {$row->student_group_id}");
    }

    private function termLabel(AcademicTerm $term): string
    {
        $termNo = $term->term_no ?? $term->term ?? '-';
        $year = $term->academicYear?->year
            ?? $term->academicYear?->name_th
            ?? '';

        return trim("ภาคเรียนที่ {$termNo}/{$year}", '/');
    }

    public function summary(
        User $user,
        int $subjectId,
        int $studentGroupId
    ): array {
        abort_unless(
            $user->canAccessTeacherAttendance(),
            403,
            'คุณไม่มีสิทธิ์ดูรายงานการเข้าเรียน'
        );

        $term = AcademicTerm::query()
            ->with('academicYear')
            ->where('is_current', true)
            ->where('is_active', true)
            ->first();

        abort_unless($term, 404, 'ไม่พบภาคเรียนปัจจุบัน');

        $group = StudentGroup::query()
            ->with([
                'educationLevel',
                'program',
                'department',
            ])
            ->findOrFail($studentGroupId);

        $classScheduleQuery = ClassSchedule::query()
            ->with([
                'subject',
                'studentGroups',
            ])
            ->where('academic_term_id', $term->id)
            ->where('subject_id', $subjectId)
            ->where('status', 'active')
            ->whereHas('studentGroups', function ($query) use ($studentGroupId) {
                $query->where('student_groups.id', $studentGroupId);
            });

        /*
        |--------------------------------------------------------------------------
        | Teacher Scope
        |--------------------------------------------------------------------------
        | ถ้า user เป็น admin + teacher ให้ยึด scope ครูผู้สอนก่อน
        | เพื่อไม่ให้เห็นข้อมูลรายวิชาของครูคนอื่นในหน้า SPA ครู
        */
        if ($user->isTeacher() && $user->teacher) {
            $classScheduleQuery->where('teacher_id', $user->teacher->id);
        } elseif (! $user->isProgrammer() && ! $user->isAdmin()) {
            $classScheduleQuery->whereRaw('1 = 0');
        }

        $classSchedules = $classScheduleQuery
            ->orderBy('day_of_week')
            ->orderBy('period_start')
            ->orderBy('period_end')
            ->get();

        abort_if(
            $classSchedules->isEmpty(),
            404,
            'ไม่พบตารางสอนของรายวิชาและกลุ่มเรียนนี้'
        );

        $subject = $classSchedules->first()->subject;

        $maxWeekNo = $this->attendanceCalculationService->reportWeeksForGroup($group);

        $weeks = $this->buildAttendanceReportWeeks(
            $term,
            $classSchedules,
            $maxWeekNo
        );

        $columns = collect($weeks)
            ->flatMap(fn($week) => $week['columns'])
            ->values();

        $columnKeys = $columns
            ->pluck('key')
            ->values();

        $classScheduleIds = $classSchedules
            ->pluck('id')
            ->map(fn($id) => (int) $id)
            ->values();

        $dateRange = [
            $columns->min('date'),
            $columns->max('date'),
        ];

        $sessions = AttendanceSession::query()
            ->where('academic_term_id', $term->id)
            ->where('subject_id', $subjectId)
            ->where('student_group_id', $studentGroupId)
            ->whereIn('class_schedule_id', $classScheduleIds)
            ->whereBetween('session_date', $dateRange)
            ->get();

        $sessionMap = $sessions->keyBy(function ($session) {
            return $this->attendanceReportCellKey(
                Carbon::parse($session->session_date)->toDateString(),
                (int) $session->period_start,
                (int) $session->period_end
            );
        });

        $sessionIds = $sessions
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->values();

        $studentIds = DB::table('student_enrollments')
            ->leftJoin(
                'enrollment_statuses',
                'enrollment_statuses.id',
                '=',
                'student_enrollments.enrollment_status_id'
            )
            ->where('student_enrollments.academic_term_id', $term->id)
            ->where('student_enrollments.student_group_id', $studentGroupId)
            ->where(function ($query) use ($subjectId, $classScheduleIds) {
                $query->where('student_enrollments.subject_id', $subjectId)
                    ->orWhereIn('student_enrollments.class_schedule_id', $classScheduleIds);
            })
            ->whereNull('student_enrollments.dropped_at')
            ->where(function ($query) {
                $query->whereNull('student_enrollments.enrollment_status_id')
                    ->orWhereIn('enrollment_statuses.code', [
                        'studying',
                        'enrolled',
                        'active',
                    ]);
            })
            ->pluck('student_enrollments.student_id')
            ->unique()
            ->values();

        $recordStudentIds = AttendanceRecord::query()
            ->join(
                'attendance_sessions',
                'attendance_sessions.id',
                '=',
                'attendance_records.attendance_session_id'
            )
            ->where('attendance_sessions.academic_term_id', $term->id)
            ->where('attendance_sessions.subject_id', $subjectId)
            ->where('attendance_sessions.student_group_id', $studentGroupId)
            ->whereIn('attendance_sessions.class_schedule_id', $classScheduleIds)
            ->whereBetween('attendance_sessions.session_date', $dateRange)
            ->pluck('attendance_records.student_id')
            ->unique()
            ->values();

        $studentIds = $studentIds
            ->merge($recordStudentIds)
            ->unique()
            ->values();

        if ($studentIds->isEmpty()) {
            $studentIds = Student::query()
                ->where('student_group_id', $studentGroupId)
                ->where('is_active', true)
                ->pluck('id')
                ->unique()
                ->values();
        }

        $students = Student::query()
            ->whereIn('id', $studentIds)
            ->orderBy('student_code')
            ->get();

        $records = AttendanceRecord::query()
            ->join(
                'attendance_sessions',
                'attendance_sessions.id',
                '=',
                'attendance_records.attendance_session_id'
            )
            ->whereIn('attendance_records.attendance_session_id', $sessionIds)
            ->whereIn('attendance_records.student_id', $studentIds)
            ->select([
                'attendance_records.student_id',
                'attendance_records.attendance_status',
                'attendance_records.remark',
                'attendance_sessions.id as session_id',
                'attendance_sessions.class_schedule_id',
                'attendance_sessions.session_date',
                'attendance_sessions.period_start',
                'attendance_sessions.period_end',
                'attendance_sessions.status as session_status',
                'attendance_sessions.submitted_at',
                'attendance_sessions.locked_at',
            ])
            ->get();

        $recordMap = $records->keyBy(function ($record) {
            $cellKey = $this->attendanceReportCellKey(
                Carbon::parse($record->session_date)->toDateString(),
                (int) $record->period_start,
                (int) $record->period_end
            );

            return "{$record->student_id}|{$cellKey}";
        });

        $studentsPayload = $students
            ->map(function ($student) use (
                $columns,
                $recordMap,
                $sessionMap
            ) {
                $recordsPayload = [];

                $summary = collect(array_keys($this->attendanceCalculationService->attendanceStatuses()))
                    ->mapWithKeys(fn (string $status) => [$status => 0])
                    ->merge([
                        'expected_periods' => 0,
                        'earned_periods' => 0,
                        'percent' => 0,
                    ])
                    ->all();

                foreach ($columns as $column) {
                    $cellKey = $column['key'];
                    $periodCount = (int) $column['period_count'];

                    $summary['expected_periods'] += $periodCount;

                    $record = $recordMap->get("{$student->id}|{$cellKey}");
                    $session = $sessionMap->get($cellKey);

                    $status = $record?->attendance_status;

                    $credit = $this->attendanceCalculationService->reportCredit(
                        $status,
                        $periodCount
                    );

                    if ($status && array_key_exists($status, $summary)) {
                        $summary[$status]++;
                    }

                    if ($credit !== null) {
                        $summary['earned_periods'] += $credit;
                    }

                    $recordsPayload[$cellKey] = [
                        'cell_key' => $cellKey,
                        'session_id' => $record?->session_id ?? $session?->id,
                        'session_status' => $record?->session_status ?? $session?->status,
                        'status' => $status,
                        'status_label' => $this->attendanceCalculationService->statusLabel($status),
                        'status_short_label' => $this->attendanceCalculationService->statusShortLabel($status),
                        'display' => $this->attendanceCalculationService->reportSymbol($status),
                        'display_symbol' => $this->attendanceCalculationService->reportSymbol($status),
                        'credit' => $credit,
                        'credit_display' => $this->formatAttendanceCredit($credit),
                        'period_count' => $periodCount,
                        'remark' => $record?->remark,
                    ];
                }

                if ($summary['expected_periods'] > 0) {
                    $summary['percent'] = round(
                        ($summary['earned_periods'] / $summary['expected_periods']) * 100,
                        2
                    );
                }

                $summary['earned_periods'] = $this->formatNumber($summary['earned_periods']);
                $summary['expected_periods'] = $this->formatNumber($summary['expected_periods']);

                return [
                    'id' => $student->id,
                    'student_id' => $student->id,
                    'student_code' => $student->student_code,
                    'full_name' => $student->full_name,
                    'photo_url' => $student->photo_url,
                    'records' => $recordsPayload,
                    'summary' => $summary,
                ];
            })
            ->values();

        return [
            'term' => [
                'id' => $term->id,
                'academic_year_id' => $term->academic_year_id,
                'term_no' => $term->term_no ?? $term->term ?? null,
                'start_date' => Carbon::parse($term->start_date)->toDateString(),
                'end_date' => Carbon::parse($term->end_date)->toDateString(),
                'label' => $this->termLabel($term),
            ],
            'subject' => [
                'id' => $subject?->id,
                'subject_code' => $subject?->subject_code,
                'name_th' => $subject?->name_th,
                'name_en' => $subject?->name_en,
                'label' => trim(($subject?->subject_code ? "{$subject->subject_code} " : '') . $subject?->name_th),
            ],
            'group' => [
                'id' => $group->id,
                'group_code' => $group->group_code,
                'name_th' => $group->name_th,
                'short_name_th' => $group->short_name_th,
                'education_level_id' => $group->education_level_id,
                'year_level' => $group->year_level,
            ],
            'max_week_no' => $maxWeekNo,
            'weeks' => $weeks,
            'column_keys' => $columnKeys,
            'summary_columns' => $this->attendanceCalculationService->summaryColumns(),
            'legend_items' => $this->attendanceCalculationService->reportLegendItems(),
            'students' => $studentsPayload,
        ];
    }

    private function buildAttendanceReportWeeks(
        AcademicTerm $term,
        $classSchedules,
        int $maxWeekNo
    ): array {
        $termWeekStart = Carbon::parse($term->start_date)
            ->startOfWeek(Carbon::MONDAY);

        return collect(range(1, $maxWeekNo))
            ->map(function ($weekNo) use ($termWeekStart, $classSchedules) {
                $weekStart = $termWeekStart
                    ->copy()
                    ->addWeeks($weekNo - 1);

                $columns = $classSchedules
                    ->map(function ($schedule) use ($weekNo, $weekStart) {
                        $date = $weekStart
                            ->copy()
                            ->addDays(((int) $schedule->day_of_week) - 1)
                            ->toDateString();

                        $periodCount = $this->periodCount(
                            (int) $schedule->period_start,
                            (int) $schedule->period_end
                        );

                        return [
                            'key' => $this->attendanceReportCellKey(
                                $date,
                                (int) $schedule->period_start,
                                (int) $schedule->period_end
                            ),
                            'week_no' => $weekNo,
                            'class_schedule_id' => (int) $schedule->id,
                            'date' => $date,
                            'date_label' => Carbon::parse($date)->format('j/n'),
                            'day_of_week' => (int) $schedule->day_of_week,
                            // 'day_label' => $this->dayOfWeekLabel((int) $schedule->day_of_week),
                            'day_label' => ThaiDate::dayShort((int) $schedule->day_of_week),
                            'period_start' => (int) $schedule->period_start,
                            'period_end' => (int) $schedule->period_end,
                            'period_count' => $periodCount,
                            'period_label' => "คาบ {$schedule->period_start}-{$schedule->period_end}",
                        ];
                    })
                    ->sortBy([
                        ['day_of_week', 'asc'],
                        ['period_start', 'asc'],
                        ['period_end', 'asc'],
                    ])
                    ->values()
                    ->all();

                return [
                    'week_no' => $weekNo,
                    'label' => "สัปดาห์ที่ {$weekNo}",
                    'columns' => $columns,
                ];
            })
            ->values()
            ->all();
    }

    private function attendanceReportCellKey(
        string $date,
        int $periodStart,
        int $periodEnd
    ): string {
        return "{$date}|{$periodStart}|{$periodEnd}";
    }

    private function periodCount(int $periodStart, int $periodEnd): int
    {
        return max(1, ($periodEnd - $periodStart) + 1);
    }

    // private function dayOfWeekLabel(int $dayOfWeek): string
    // {
    //     return ThaiDate::dayShort($dayOfWeek);
    // }

    // private function attendanceStatusLabel(?string $status): string
    // {
    //     return match ($status) {
    //         'present' => 'มา',
    //         'late' => 'มาสาย',
    //         'personal_leave' => 'ลากิจ',
    //         'sick_leave' => 'ลาป่วย',
    //         'absent' => 'ขาด',
    //         default => 'ยังไม่เช็ค',
    //     };
    // }

    // private function attendanceStatusShortLabel(?string $status): string
    // {
    //     return match ($status) {
    //         'present' => 'มา',
    //         'late' => 'สาย',
    //         'personal_leave' => 'กิจ',
    //         'sick_leave' => 'ป่วย',
    //         'absent' => 'ขาด',
    //         default => '-',
    //     };
    // }

    private function formatAttendanceCredit(?float $credit): string
    {
        if ($credit === null) {
            return '-';
        }

        return $this->formatNumber($credit);
    }

    private function formatNumber(float|int $value): string
    {
        $value = round((float) $value, 2);

        if (floor($value) == $value) {
            return (string) (int) $value;
        }

        return rtrim(rtrim(number_format($value, 2, '.', ''), '0'), '.');
    }
}
