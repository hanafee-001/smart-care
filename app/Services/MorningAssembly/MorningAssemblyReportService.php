<?php

namespace App\Services\MorningAssembly;

use App\Models\AcademicTerm;
use App\Models\MorningAssemblySession;
use App\Models\MorningAssemblyStudentExemption;
use App\Models\Student;
use App\Models\StudentGroup;
use App\Models\User;
use App\Services\Attendance\AttendanceCalculationService;
use App\Support\ThaiDate;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class MorningAssemblyReportService
{
    public function __construct(
        private AttendanceCalculationService $attendanceCalculationService
    ) {
    }

    public function summary(
        User $user,
        int $studentGroupId,
        ?int $requestedWeekNo = null
    ): array {
        $context = $this->resolveContext($user, $studentGroupId);

        /** @var AcademicTerm $term */
        $term = $context['term'];
        /** @var StudentGroup $group */
        $group = $context['group'];
        /** @var Carbon $startDate */
        $startDate = $context['start_date'];
        /** @var Carbon $assemblyEndDate */
        $assemblyEndDate = $context['assembly_end_date'];
        /** @var Carbon $summaryEndDate */
        $summaryEndDate = $context['summary_end_date'];
        $maxWeekNo = (int) $context['max_week_no'];
        $currentWeekNo = (int) $context['current_week_no'];

        $weekNo = $requestedWeekNo ?: $currentWeekNo;
        $weekNo = max(1, min((int) $weekNo, $maxWeekNo));

        $weekStart = $startDate->copy()->addWeeks($weekNo - 1);

        $dates = collect(range(0, 4))
            ->map(function (int $offset) use ($weekStart, $assemblyEndDate) {
                $date = $weekStart->copy()->addDays($offset);

                return $this->dateResource($date, $assemblyEndDate);
            })
            ->values();

        $students = $this->studentsForGroup($group);
        $studentIds = $students->pluck('id')->map(fn ($id) => (int) $id)->values();
        $dateStrings = $dates->pluck('date')->values();

        $weekRecords = $this->recordMap(
            $term,
            $group,
            $dateStrings,
            $studentIds
        );

        $weekExemptions = $this->exemptionsForRange(
            $term,
            $group,
            $dateStrings->first(),
            $dateStrings->last(),
            $studentIds
        );

        $summaryCounts = $this->summaryCounts(
            $term,
            $group,
            $startDate,
            $summaryEndDate,
            $studentIds
        );

        $students = $students
            ->map(function (Student $student) use (
                $dates,
                $weekRecords,
                $weekExemptions,
                $summaryCounts
            ) {
                $recordsByDate = [];

                foreach ($dates as $day) {
                    $date = $day['date'];
                    $key = $this->recordKey((int) $student->id, $date);
                    $record = $weekRecords->get($key);

                    if ($record) {
                        $recordsByDate[$date] = $this->statusResource(
                            $record->status,
                            $record->remark
                        );
                        continue;
                    }

                    $activeExemption = $this->findActiveExemption(
                        $weekExemptions->get($student->id, collect()),
                        $date
                    );

                    if ($activeExemption) {
                        $recordsByDate[$date] = $this->statusResource(
                            'exempted',
                            $activeExemption->reason
                        );
                        continue;
                    }

                    $recordsByDate[$date] = $this->statusResource(null, null);
                }

                $summary = $this->completeSummary(
                    $summaryCounts[$student->id] ?? $this->emptySummary()
                );

                return [
                    'id' => (int) $student->id,
                    'student_code' => $student->student_code,
                    'full_name' => $student->full_name,
                    'records' => $recordsByDate,
                    'summary' => $summary,
                ];
            })
            ->values();

        return [
            'term' => $this->termResource($term),
            'group' => $this->groupResource($group),
            'week_no' => $weekNo,
            'max_week_no' => $maxWeekNo,
            'week_options' => collect(range(1, $maxWeekNo))
                ->map(fn (int $number) => [
                    'value' => $number,
                    'label' => "สัปดาห์ที่ {$number}",
                ])
                ->values(),
            'dates' => $dates,
            'summary_until_date' => $summaryEndDate->toDateString(),
            'students' => $students,
        ];
    }

    public function exportDataset(User $user, int $studentGroupId): array
    {
        $context = $this->resolveContext($user, $studentGroupId);

        /** @var AcademicTerm $term */
        $term = $context['term'];
        /** @var StudentGroup $group */
        $group = $context['group'];
        /** @var Carbon $startDate */
        $startDate = $context['start_date'];
        /** @var Carbon $assemblyEndDate */
        $assemblyEndDate = $context['assembly_end_date'];
        /** @var Carbon $summaryEndDate */
        $summaryEndDate = $context['summary_end_date'];
        $maxWeekNo = (int) $context['max_week_no'];

        $weeks = collect(range(1, $maxWeekNo))
            ->map(function (int $weekNo) use ($startDate, $assemblyEndDate) {
                $weekStart = $startDate->copy()->addWeeks($weekNo - 1);

                $columns = collect(range(0, 4))
                    ->map(function (int $offset) use ($weekStart, $assemblyEndDate) {
                        $date = $weekStart->copy()->addDays($offset);
                        $resource = $this->dateResource($date, $assemblyEndDate);

                        return [
                            'key' => $resource['date'],
                            'date' => $resource['date'],
                            'day_label' => $resource['mobile_label'],
                            'date_label' => $date->format('j/n'),
                            'full_label' => $resource['label'],
                            'is_in_term' => $resource['is_in_term'],
                        ];
                    })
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

        $allDateStrings = collect($weeks)
            ->flatMap(fn (array $week) => collect($week['columns'])->pluck('date'))
            ->values();

        /*
         * เตรียมโครงสร้างรายเดือนจากคอลัมน์วันเดิม
         * เพื่อให้ PDF แสดงเดือนละหน้า และ Excel มี Sheet แยกรายเดือน
         * โดยยังใช้ข้อมูลชุดเดียวกับรายงานรวมทั้งภาคเรียน
         */
        $months = $this->buildMonths($weeks);

        $students = $this->studentsForGroup($group);
        $studentIds = $students->pluck('id')->map(fn ($id) => (int) $id)->values();

        $recordMap = $this->recordMap(
            $term,
            $group,
            $allDateStrings,
            $studentIds
        );

        $exemptions = $this->exemptionsForRange(
            $term,
            $group,
            $allDateStrings->first(),
            $allDateStrings->last(),
            $studentIds
        );

        $summaryCounts = $this->summaryCounts(
            $term,
            $group,
            $startDate,
            $summaryEndDate,
            $studentIds
        );

        $students = $students
            ->map(function (Student $student) use (
                $weeks,
                $months,
                $recordMap,
                $exemptions,
                $summaryCounts
            ) {
                $records = [];

                foreach ($weeks as $week) {
                    foreach ($week['columns'] as $column) {
                        $date = $column['date'];
                        $key = $this->recordKey((int) $student->id, $date);
                        $record = $recordMap->get($key);

                        if ($record) {
                            $records[$date] = $this->statusResource(
                                $record->status,
                                $record->remark
                            );
                            continue;
                        }

                        $activeExemption = $this->findActiveExemption(
                            $exemptions->get($student->id, collect()),
                            $date
                        );

                        if ($activeExemption) {
                            $records[$date] = $this->statusResource(
                                'exempted',
                                $activeExemption->reason
                            );
                            continue;
                        }

                        $records[$date] = $this->statusResource(null, null);
                    }
                }

                $monthlySummaries = [];

                foreach ($months as $month) {
                    $monthlySummaries[$month['key']] = $this->summaryForColumns(
                        $records,
                        $month['columns'] ?? []
                    );
                }

                return [
                    'id' => (int) $student->id,
                    'student_code' => $student->student_code,
                    'full_name' => $student->full_name,
                    'records' => $records,
                    'summary' => $this->completeSummary(
                        $summaryCounts[$student->id] ?? $this->emptySummary()
                    ),
                    'monthly_summaries' => $monthlySummaries,
                ];
            })
            ->values()
            ->all();

        return [
            'term' => $this->termResource($term),
            'group' => $this->groupResource($group),
            'max_week_no' => $maxWeekNo,
            'summary_until_date' => $summaryEndDate->toDateString(),
            'weeks' => $weeks,
            'months' => $months,
            'students' => $students,
            'summary_columns' => $this->summaryColumns(),
            'legend_items' => $this->legendItems(),
            'generated_at' => now()->toDateTimeString(),
            'generated_by' => $user->name,
        ];
    }

    /**
     * จัดคอลัมน์วันจากโครงสร้างรายสัปดาห์ให้เป็นรายเดือน
     * โดยเก็บ week_no ไว้เพื่อให้หัวตารางรายเดือนยังเห็นเลขสัปดาห์ได้
     */
    private function buildMonths(array $weeks): array
    {
        $columns = collect($weeks)
            ->flatMap(function (array $week) {
                return collect($week['columns'] ?? [])
                    ->map(function (array $column) use ($week) {
                        return array_merge($column, [
                            'week_no' => (int) ($week['week_no'] ?? 0),
                        ]);
                    });
            })
            ->filter(fn (array $column) => (bool) ($column['is_in_term'] ?? true))
            ->values();

        return $columns
            ->groupBy(function (array $column) {
                return Carbon::parse($column['date'])->format('Y-m');
            })
            ->map(function (Collection $monthColumns, string $monthKey) {
                $firstDate = Carbon::parse($monthColumns->first()['date']);
                $buddhistYear = $firstDate->year + 543;

                $monthFull = config(
                    'smartcare.thai_date.months_full.' . $firstDate->month,
                    $firstDate->format('m')
                );

                $monthShort = config(
                    'smartcare.thai_date.months_short.' . $firstDate->month,
                    $firstDate->format('m')
                );

                $weekGroups = $monthColumns
                    ->groupBy('week_no')
                    ->map(function (Collection $weekColumns, $weekNo) {
                        return [
                            'week_no' => (int) $weekNo,
                            'label' => 'สัปดาห์ที่ ' . (int) $weekNo,
                            'columns' => $weekColumns
                                ->map(function (array $column) {
                                    unset($column['week_no']);

                                    return $column;
                                })
                                ->values()
                                ->all(),
                        ];
                    })
                    ->values()
                    ->all();

                $cleanColumns = $monthColumns
                    ->map(function (array $column) {
                        unset($column['week_no']);

                        return $column;
                    })
                    ->values()
                    ->all();

                return [
                    'key' => $monthKey,
                    'month' => $firstDate->month,
                    'year' => $firstDate->year,
                    'buddhist_year' => $buddhistYear,
                    'label' => "{$monthFull} {$buddhistYear}",
                    'short_label' => "{$monthShort} " . substr((string) $buddhistYear, -2),
                    'columns' => $cleanColumns,
                    'week_groups' => $weekGroups,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * สรุปเฉพาะคอลัมน์วันที่ที่ส่งเข้ามา เช่น สรุปประจำเดือน
     * ใช้สูตรเดียวกับรายงานสะสม และไม่นับ exempted เป็นตัวหาร
     */
    private function summaryForColumns(array $records, array $columns): array
    {
        $summary = $this->emptySummary();

        foreach ($columns as $column) {
            $status = $records[$column['date']]['status'] ?? null;

            if ($status && array_key_exists($status, $summary)) {
                $summary[$status]++;
            }
        }

        return $this->completeSummary($summary);
    }

    private function resolveContext(User $user, int $studentGroupId): array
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

        $group = StudentGroup::query()
            ->with([
                'educationLevel',
                'department',
                'program',
                'entryAcademicYear',
            ])
            ->findOrFail($studentGroupId);

        $canAccess = $user->teacher
            ->advisingGroups()
            ->where('student_groups.id', $group->id)
            ->exists();

        abort_unless(
            $canAccess,
            403,
            'คุณไม่มีสิทธิ์เข้าถึงกลุ่มเรียนนี้ หรือไม่ได้เป็นครูที่ปรึกษาของกลุ่มนี้'
        );

        $startDate = Carbon::parse($term->start_date)->startOfDay();
        $termEndDate = Carbon::parse($term->end_date)->startOfDay();
        $today = now()->startOfDay();

        $maxWeekNo = $this->attendanceCalculationService
            ->reportWeeksForGroup($group);

        $assemblyEndDate = $startDate->copy()
            ->addWeeks($maxWeekNo)
            ->subDay()
            ->startOfDay();

        if ($assemblyEndDate->gt($termEndDate)) {
            $assemblyEndDate = $termEndDate->copy();
        }

        $summaryEndDate = $today->gt($assemblyEndDate)
            ? $assemblyEndDate->copy()
            : $today->copy();

        if ($summaryEndDate->lt($startDate)) {
            $summaryEndDate = $startDate->copy();
        }

        $currentWeekNo = $today->lt($startDate)
            ? 1
            : (int) floor($startDate->diffInDays($today) / 7) + 1;

        $currentWeekNo = max(1, min($currentWeekNo, $maxWeekNo));

        return [
            'term' => $term,
            'group' => $group,
            'start_date' => $startDate,
            'assembly_end_date' => $assemblyEndDate,
            'summary_end_date' => $summaryEndDate,
            'max_week_no' => $maxWeekNo,
            'current_week_no' => $currentWeekNo,
        ];
    }

    private function studentsForGroup(StudentGroup $group): Collection
    {
        return Student::query()
            ->where('student_group_id', $group->id)
            ->where('is_active', true)
            ->where('status', 'studying')
            ->orderBy('student_code')
            ->get();
    }

    private function recordMap(
        AcademicTerm $term,
        StudentGroup $group,
        Collection $dateStrings,
        Collection $studentIds
    ): Collection {
        if ($dateStrings->isEmpty() || $studentIds->isEmpty()) {
            return collect();
        }

        $sessions = MorningAssemblySession::query()
            ->where('academic_term_id', $term->id)
            ->where('student_group_id', $group->id)
            ->whereIn('session_date', $dateStrings->all())
            ->where('status', '!=', 'cancelled')
            ->with(['records' => function ($query) use ($studentIds) {
                $query->whereIn('student_id', $studentIds->all());
            }])
            ->get();

        $map = collect();

        foreach ($sessions as $session) {
            $date = optional($session->session_date)->toDateString();

            foreach ($session->records as $record) {
                $map->put(
                    $this->recordKey((int) $record->student_id, $date),
                    $record
                );
            }
        }

        return $map;
    }

    private function exemptionsForRange(
        AcademicTerm $term,
        StudentGroup $group,
        ?string $firstDate,
        ?string $lastDate,
        Collection $studentIds
    ): Collection {
        if (! $firstDate || ! $lastDate || $studentIds->isEmpty()) {
            return collect();
        }

        return MorningAssemblyStudentExemption::query()
            ->where('academic_term_id', $term->id)
            ->where('student_group_id', $group->id)
            ->whereIn('student_id', $studentIds->all())
            ->where('is_active', true)
            ->where(function ($query) use ($lastDate) {
                $query->whereNull('start_date')
                    ->orWhereDate('start_date', '<=', $lastDate);
            })
            ->where(function ($query) use ($firstDate) {
                $query->whereNull('end_date')
                    ->orWhereDate('end_date', '>=', $firstDate);
            })
            ->get()
            ->groupBy('student_id');
    }

    private function summaryCounts(
        AcademicTerm $term,
        StudentGroup $group,
        Carbon $startDate,
        Carbon $summaryEndDate,
        Collection $studentIds
    ): array {
        if ($studentIds->isEmpty()) {
            return [];
        }

        $sessions = MorningAssemblySession::query()
            ->where('academic_term_id', $term->id)
            ->where('student_group_id', $group->id)
            ->whereDate('session_date', '>=', $startDate)
            ->whereDate('session_date', '<=', $summaryEndDate)
            ->where('status', '!=', 'cancelled')
            ->with(['records' => function ($query) use ($studentIds) {
                $query->whereIn('student_id', $studentIds->all());
            }])
            ->get();

        $summaryCounts = [];

        foreach ($sessions as $session) {
            foreach ($session->records as $record) {
                if (! $record->status) {
                    continue;
                }

                $studentId = (int) $record->student_id;
                $summaryCounts[$studentId] ??= $this->emptySummary();

                if (array_key_exists($record->status, $summaryCounts[$studentId])) {
                    $summaryCounts[$studentId][$record->status]++;
                }
            }
        }

        return $summaryCounts;
    }

    private function dateResource(Carbon $date, Carbon $assemblyEndDate): array
    {
        return [
            'date' => $date->toDateString(),
            'label' => ThaiDate::shortDayDate($date),
            'mobile_label' => ThaiDate::dayShort($date),
            'is_in_term' => $date->lte($assemblyEndDate),
        ];
    }

    private function termResource(AcademicTerm $term): array
    {
        $termNo = $term->term_no ?? $term->term ?? '-';
        $year = $term->academicYear?->year
            ?? $term->academicYear?->name_th
            ?? '';

        return [
            'id' => (int) $term->id,
            'academic_year_id' => (int) $term->academic_year_id,
            'term' => $term->term ?? $term->term_no ?? null,
            'term_no' => $term->term_no ?? $term->term ?? null,
            'start_date' => optional($term->start_date)->toDateString(),
            'end_date' => optional($term->end_date)->toDateString(),
            'label' => trim("ภาคเรียนที่ {$termNo}/{$year}", '/'),
        ];
    }

    private function groupResource(StudentGroup $group): array
    {
        return [
            'id' => (int) $group->id,
            'group_code' => $group->group_code,
            'name_th' => $group->name_th,
            'short_name_th' => $group->short_name_th,
            'education_level_id' => $group->education_level_id,
            'department_id' => $group->department_id,
            'program_id' => $group->program_id,
            'education_level' => $group->educationLevel ? [
                'id' => (int) $group->educationLevel->id,
                'name_th' => $group->educationLevel->name_th,
                'short_name_th' => $group->educationLevel->short_name_th,
                'name_en' => $group->educationLevel->name_en,
                'short_name_en' => $group->educationLevel->short_name_en,
            ] : null,
        ];
    }

    private function emptySummary(): array
    {
        return [
            'present' => 0,
            'late' => 0,
            'personal_leave' => 0,
            'sick_leave' => 0,
            'absent' => 0,
            'exempted' => 0,
        ];
    }

    private function completeSummary(array $summary): array
    {
        $countable =
            (int) ($summary['present'] ?? 0) +
            (int) ($summary['late'] ?? 0) +
            (int) ($summary['personal_leave'] ?? 0) +
            (int) ($summary['sick_leave'] ?? 0) +
            (int) ($summary['absent'] ?? 0);

        $attended =
            (int) ($summary['present'] ?? 0) +
            (int) ($summary['late'] ?? 0);

        $summary['total'] = $countable;
        $summary['attendance_percent'] = $countable > 0
            ? round(($attended / $countable) * 100, 1)
            : 0;

        return $summary;
    }

    private function statusResource(?string $status, ?string $remark = null): array
    {
        $meta = match ($status) {
            'present' => ['label' => 'มา', 'symbol' => '✓'],
            'late' => ['label' => 'สาย', 'symbol' => 'ส'],
            'personal_leave' => ['label' => 'ลากิจ', 'symbol' => 'ก'],
            'sick_leave' => ['label' => 'ลาป่วย', 'symbol' => 'ป'],
            'absent' => ['label' => 'ขาด', 'symbol' => '×'],
            'exempted' => ['label' => 'ยกเว้น', 'symbol' => ''],
            default => ['label' => 'ไม่มีข้อมูล', 'symbol' => '-'],
        };

        return [
            'status' => $status,
            'status_label' => $meta['label'],
            'symbol' => $meta['symbol'],
            'remark' => $remark,
        ];
    }

    private function findActiveExemption(
        Collection $exemptions,
        string $date
    ): ?MorningAssemblyStudentExemption {
        $targetDate = Carbon::parse($date)->startOfDay();

        foreach ($exemptions as $exemption) {
            $start = $exemption->start_date
                ? Carbon::parse($exemption->start_date)->startOfDay()
                : null;

            $end = $exemption->end_date
                ? Carbon::parse($exemption->end_date)->startOfDay()
                : null;

            if ($start && $targetDate->lt($start)) {
                continue;
            }

            if ($end && $targetDate->gt($end)) {
                continue;
            }

            return $exemption;
        }

        return null;
    }

    private function recordKey(int $studentId, string $date): string
    {
        return "{$studentId}|{$date}";
    }

    private function summaryColumns(): array
    {
        return [
            ['key' => 'present', 'label' => 'มา'],
            ['key' => 'late', 'label' => 'สาย'],
            ['key' => 'personal_leave', 'label' => 'กิจ'],
            ['key' => 'sick_leave', 'label' => 'ป่วย'],
            ['key' => 'absent', 'label' => 'ขาด'],
            ['key' => 'total', 'label' => 'รวม'],
            ['key' => 'attendance_percent', 'label' => '%'],
        ];
    }

    private function legendItems(): array
    {
        return [
            ['status' => 'present', 'label' => 'มา (เครื่องหมายถูก)', 'symbol' => ''],
            ['status' => 'late', 'label' => 'สาย', 'symbol' => 'ส'],
            ['status' => 'personal_leave', 'label' => 'ลากิจ', 'symbol' => 'ก'],
            ['status' => 'sick_leave', 'label' => 'ลาป่วย', 'symbol' => 'ป'],
            ['status' => 'absent', 'label' => 'ขาด', 'symbol' => '×'],
            ['status' => 'exempted', 'label' => 'พื้นสีเทา = ยกเว้น', 'symbol' => ''],
            ['status' => 'none', 'label' => 'ไม่มีข้อมูล', 'symbol' => '-'],
        ];
    }
}
