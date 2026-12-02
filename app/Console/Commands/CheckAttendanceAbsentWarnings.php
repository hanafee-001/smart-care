<?php

namespace App\Console\Commands;

use App\Models\AcademicTerm;
use App\Models\AttendanceRecord;
use App\Models\NotificationEventLog;
use App\Models\Student;
use App\Models\Subject;
use App\Services\Attendance\AttendanceCalculationService;
use App\Services\Notifications\SmartCareNotificationService;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class CheckAttendanceAbsentWarnings extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'smartcare:check-attendance-absent-warnings
        {--date= : วันที่ต้องการตรวจสะสมถึงวันนั้น รูปแบบ YYYY-MM-DD}
        {--force : ส่งซ้ำแม้เคยมี log แล้ว ใช้สำหรับทดสอบหรือส่งซ้ำแบบจำเป็น}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'ตรวจนักเรียนที่มีผลเข้าเรียนเทียบเท่าขาดครบเกณฑ์ และแจ้งครูที่ปรึกษา/ผู้ปกครอง';

    /** @var array<int, int> */
    private array $thresholds = [];

    /**
     * Execute the console command.
     *
     * @return int
     */
    public function handle(
        SmartCareNotificationService $notificationService,
        AttendanceCalculationService $attendanceCalculationService
    ): int {
        $timezone = config('app.timezone', 'Asia/Bangkok');
        $this->thresholds = $this->configuredThresholds();

        $date = $this->option('date')
            ? Carbon::parse($this->option('date'), $timezone)->startOfDay()
            : now($timezone)->startOfDay();

        $force = (bool) $this->option('force');

        $notificationTypeCode = 'attendance.absent.warning';
        $ruleCode = 'attendance.absent.warning.threshold';

        $advisorDatabaseRuleEnabled = $notificationService->isRuleEnabled(
            notificationTypeCode: $notificationTypeCode,
            recipientRole: 'advisor_teacher',
            channel: 'database',
            timingType: 'scheduled'
        );

        $advisorWebPushRuleEnabled = $notificationService->isRuleEnabled(
            notificationTypeCode: $notificationTypeCode,
            recipientRole: 'advisor_teacher',
            channel: 'webpush',
            timingType: 'scheduled'
        );

        $guardianDatabaseRuleEnabled = $notificationService->isRuleEnabled(
            notificationTypeCode: $notificationTypeCode,
            recipientRole: 'guardian',
            channel: 'database',
            timingType: 'scheduled'
        );

        $guardianWebPushRuleEnabled = $notificationService->isRuleEnabled(
            notificationTypeCode: $notificationTypeCode,
            recipientRole: 'guardian',
            channel: 'webpush',
            timingType: 'scheduled'
        );

        $advisorChannels = collect([
            $advisorDatabaseRuleEnabled ? 'database' : null,
            $advisorWebPushRuleEnabled ? 'webpush' : null,
        ])->filter()->values()->all();

        $guardianChannels = collect([
            $guardianDatabaseRuleEnabled ? 'database' : null,
            $guardianWebPushRuleEnabled ? 'webpush' : null,
        ])->filter()->values()->all();

        if (empty($advisorChannels) && empty($guardianChannels)) {
            $this->warn('Notification rule is disabled: attendance.absent.warning / advisor_teacher หรือ guardian / database หรือ webpush / scheduled');

            return self::SUCCESS;
        }

        $teachingDayOfWeek = $this->resolveTeachingDay($date);

        if (is_null($teachingDayOfWeek)) {
            $this->info('วันนี้ไม่ใช่วันเรียนตามระบบปัจจุบัน จึงไม่ตรวจการขาดเรียนสะสม');

            return self::SUCCESS;
        }

        $term = AcademicTerm::query()
            ->where('is_current', true)
            ->where('is_active', true)
            ->first();

        if (!$term) {
            $this->warn('ไม่พบภาคเรียนปัจจุบัน');

            return self::SUCCESS;
        }

        // $summaryRows = $this->getAbsenceSummaryRows($term->id, $date);
        $summaryRows = $this->getAbsenceSummaryRows(
            $term->id,
            $date,
            $attendanceCalculationService
        );

        if ($summaryRows->isEmpty()) {
            $this->info("วันที่ตรวจ: {$date->toDateString()}");
            $this->info('ไม่พบนักเรียนที่มีผลเข้าเรียนถึงเกณฑ์แจ้งเตือน');

            return self::SUCCESS;
        }

        $studentIds = $summaryRows->pluck('student_id')->unique()->values();
        $subjectIds = $summaryRows->pluck('subject_id')->unique()->values();

        $students = Student::query()
            ->with([
                'studentGroup.advisors.user',
                'guardians.user',
            ])
            ->whereIn('id', $studentIds)
            ->get()
            ->keyBy('id');

        $subjects = Subject::query()
            ->whereIn('id', $subjectIds)
            ->get()
            ->keyBy('id');

        $checked = 0;
        $sent = 0;
        $skipped = 0;
        $alreadySentCount = 0;
        $noRecipientCount = 0;
        $advisorSentCount = 0;
        $guardianSentCount = 0;

        foreach ($summaryRows as $row) {
            $checked++;

            $absenceScore = round((float) $row->absence_score, 2);
            $threshold = $this->resolveThreshold($absenceScore);

            if (is_null($threshold)) {
                $skipped++;
                continue;
            }

            $student = $students->get($row->student_id);
            $subject = $subjects->get($row->subject_id);

            if (!$student || !$subject) {
                $skipped++;
                continue;
            }

            $eventKey = $this->buildAbsentWarningEventKey(
                termId: $term->id,
                subjectId: $subject->id,
                studentId: $student->id,
                threshold: $threshold
            );

            $sendKey = $force
                ? 'scheduled:force:' . now($timezone)->format('YmdHisv')
                : 'scheduled';

            $alreadySent = NotificationEventLog::query()
                ->where('event_key', $eventKey)
                ->where('send_key', 'scheduled')
                ->exists();

            if ($alreadySent && !$force) {
                $alreadySentCount++;
                continue;
            }

            $advisorUsers = collect();

            if (!empty($advisorChannels)) {
                $advisorUsers = $student->studentGroup?->advisors
                    ? $student->studentGroup->advisors
                    ->filter(fn($teacher) => (bool) $teacher->is_active && !is_null($teacher->user_id))
                    ->map(fn($teacher) => $teacher->user)
                    ->filter()
                    ->unique('id')
                    ->values()
                    : collect();
            }

            $guardianUsers = collect();

            if (!empty($guardianChannels)) {
                $guardianUsers = $student->guardians
                    ->filter(function ($guardian) {
                        return (bool) $guardian->is_active
                            && !is_null($guardian->user_id)
                            && (bool) $guardian->pivot?->can_receive_notification;
                    })
                    ->map(fn($guardian) => $guardian->user)
                    ->filter()
                    ->unique('id')
                    ->values();
            }

            if ($advisorUsers->isEmpty() && $guardianUsers->isEmpty()) {
                $noRecipientCount++;
                continue;
            }

            $studentName = $student->full_name ?? "นักเรียน #{$student->id}";
            $groupName = $student->studentGroup?->short_name_th
                ?? $student->studentGroup?->name_th
                ?? 'ไม่ระบุกลุ่มเรียน';

            $subjectCode = $subject->subject_code;
            $subjectName = $subject->name_th ?? 'ไม่ระบุรายวิชา';

            $title = $threshold >= 5
                ? 'แจ้งเตือนเร่งติดตาม: นักเรียนขาดเรียนสะสม'
                : 'แจ้งเตือนเฝ้าระวัง: นักเรียนขาดเรียนสะสม';

            $body = $this->buildNotificationBody(
                studentName: $studentName,
                groupName: $groupName,
                subjectCode: $subjectCode,
                subjectName: $subjectName,
                absenceScore: $absenceScore,
                threshold: $threshold,
                absentCount: (int) $row->absent_count,
                personalLeaveCount: (int) $row->personal_leave_count,
                sickLeaveCount: (int) $row->sick_leave_count,
                lateCount: (int) $row->late_count
            );

            $payload = [
                'rule_code' => $ruleCode,
                'event_key' => $eventKey,
                'send_key' => $sendKey,
                'event_date' => $date->toDateString(),
                'academic_term_id' => $term->id,
                'student_id' => $student->id,
                'student_group_id' => $student->student_group_id,
                'subject_id' => $subject->id,
                'threshold' => $threshold,
                'absence_score' => $absenceScore,
                'absence_weights' => $attendanceCalculationService->absenceWeights(),
                'counts' => [
                    'absent' => (int) $row->absent_count,
                    'personal_leave' => (int) $row->personal_leave_count,
                    'sick_leave' => (int) $row->sick_leave_count,
                    'late' => (int) $row->late_count,
                ],
                'advisor_user_ids' => $advisorUsers->pluck('id')->values()->all(),
                'guardian_user_ids' => $guardianUsers->pluck('id')->values()->all(),
            ];

            $advisorUrl = "/teacher/advisor-attendance?student_id={$student->id}&subject_id={$subject->id}";
            $guardianUrl = "/guardian/attendance?student_id={$student->id}&subject_id={$subject->id}";

            $advisorMessage = null;
            $guardianMessage = null;

            if ($advisorUsers->isNotEmpty()) {
                $advisorMessage = $notificationService->sendToUsers([
                    'notification_type_code' => $notificationTypeCode,
                    'trigger_source' => 'scheduled',
                    'title' => $title,
                    'body' => $body,
                    'link_url' => $advisorUrl,
                    'priority' => $threshold >= 5 ? 'high' : 'normal',
                    'sender_user_id' => null,
                    'target_type' => 'student_absence_warning_advisor',
                    'target_payload' => array_merge($payload, [
                        'recipient_role' => 'advisor_teacher',
                        'link_url' => $advisorUrl,
                        'channels' => $advisorChannels,
                    ]),
                    'channels' => $advisorChannels,
                ], $advisorUsers);

                $advisorSentCount++;
            }

            if ($guardianUsers->isNotEmpty()) {
                $guardianMessage = $notificationService->sendToUsers([
                    'notification_type_code' => $notificationTypeCode,
                    'trigger_source' => 'scheduled',
                    'title' => $title,
                    'body' => $body,
                    'link_url' => $guardianUrl,
                    'priority' => $threshold >= 5 ? 'high' : 'normal',
                    'sender_user_id' => null,
                    'target_type' => 'student_absence_warning_guardian',
                    'target_payload' => array_merge($payload, [
                        'recipient_role' => 'guardian',
                        'link_url' => $guardianUrl,
                        'channels' => $guardianChannels,
                    ]),
                    'channels' => $guardianChannels,
                ], $guardianUsers);

                $guardianSentCount++;
            }

            $payload['advisor_message_id'] = $advisorMessage?->id;
            $payload['guardian_message_id'] = $guardianMessage?->id;
            $payload['advisor_link_url'] = $advisorUrl;
            $payload['guardian_link_url'] = $guardianUrl;
            $payload['advisor_channels'] = $advisorChannels;
            $payload['guardian_channels'] = $guardianChannels;

            NotificationEventLog::create([
                'notification_message_id' => $advisorMessage?->id ?? $guardianMessage?->id,
                'parent_message_id' => null,
                'notification_type_code' => $notificationTypeCode,
                'rule_code' => $ruleCode,
                'event_key' => $eventKey,
                'send_key' => $sendKey,
                'trigger_source' => 'scheduled',
                'dedupe_strategy' => $force ? 'force' : 'once',
                'event_date' => $date->toDateString(),
                'source_type' => Student::class,
                'source_id' => $student->id,
                'academic_term_id' => $term->id,
                'class_schedule_id' => null,
                'student_group_id' => $student->student_group_id,
                'student_id' => $student->id,
                'teacher_id' => null,
                'subject_id' => $subject->id,
                'sent_at' => now($timezone),
                'payload' => $payload,
            ]);

            $sent++;
        }

        $this->info("วันที่ตรวจ: {$date->toDateString()}");
        $this->info("ตรวจทั้งหมด {$checked} รายการ");
        $this->info("ส่งแจ้งเตือน {$sent} เหตุการณ์");
        $this->info("ส่งถึงครูที่ปรึกษา {$advisorSentCount} รายการ");
        $this->info("ส่งถึงผู้ปกครอง {$guardianSentCount} รายการ");
        $this->info("เคยแจ้งแล้ว {$alreadySentCount} รายการ");
        $this->info("ไม่มีผู้รับแจ้งเตือน {$noRecipientCount} รายการ");
        $this->info("ข้าม {$skipped} รายการ");

        return self::SUCCESS;
    }

    /**
     * อ่านเกณฑ์จาก config/smartcare.php
     * รองรับทั้ง string เช่น "3,5" และ array เช่น [3, 5]
     *
     * @return array<int, int>
     */
    private function configuredThresholds(): array
    {
        $configured = config(
            'smartcare.attendance.absence_warning_thresholds',
            '3,5'
        );

        $values = is_array($configured)
            ? $configured
            : explode(',', (string) $configured);

        $thresholds = collect($values)
            ->map(fn ($value) => (int) trim((string) $value))
            ->filter(fn (int $value) => $value > 0)
            ->unique()
            ->sort()
            ->values()
            ->all();

        return $thresholds ?: [3, 5];
    }

    private function getAbsenceSummaryRows(
        int $academicTermId,
        Carbon $date,
        AttendanceCalculationService $attendanceCalculationService
    ) {
        return AttendanceRecord::query()
            ->join('attendance_sessions', 'attendance_sessions.id', '=', 'attendance_records.attendance_session_id')
            ->select([
                'attendance_records.student_id',
                'attendance_sessions.subject_id',
                DB::raw(
                    $attendanceCalculationService
                        ->absenceScoreSumSql(
                            'attendance_records.attendance_status'
                        ) . ' AS absence_score'
                ),
                DB::raw("SUM(CASE WHEN attendance_records.attendance_status = 'absent' THEN 1 ELSE 0 END) AS absent_count"),
                DB::raw("SUM(CASE WHEN attendance_records.attendance_status = 'personal_leave' THEN 1 ELSE 0 END) AS personal_leave_count"),
                DB::raw("SUM(CASE WHEN attendance_records.attendance_status = 'sick_leave' THEN 1 ELSE 0 END) AS sick_leave_count"),
                DB::raw("SUM(CASE WHEN attendance_records.attendance_status = 'late' THEN 1 ELSE 0 END) AS late_count"),
            ])
            ->where('attendance_sessions.academic_term_id', $academicTermId)
            ->whereDate('attendance_sessions.session_date', '<=', $date->toDateString())
            ->where(function ($query) {
                $query->whereNotNull('attendance_sessions.submitted_at')
                    ->orWhereIn('attendance_sessions.status', ['submitted', 'locked']);
            })
            ->whereIn(
                'attendance_records.attendance_status',
                $attendanceCalculationService->absenceStatuses()
            )
            ->groupBy([
                'attendance_records.student_id',
                'attendance_sessions.subject_id',
            ])
            ->havingRaw('absence_score >= ?', [min($this->thresholds)])
            ->get();
    }

    private function resolveThreshold(float $absenceScore): ?int
    {
        $sortedThresholds = collect($this->thresholds)
            ->sortDesc()
            ->values();

        foreach ($sortedThresholds as $threshold) {
            if ($absenceScore >= $threshold) {
                return (int) $threshold;
            }
        }

        return null;
    }

    private function resolveTeachingDay(Carbon $date): ?int
    {
        /*
         |--------------------------------------------------------------------------
         | Phase ปัจจุบัน
         |--------------------------------------------------------------------------
         | ใช้วันจริงตามปฏิทิน จันทร์-ศุกร์ ก่อน
         |
         | Phase ต่อไปสามารถเปลี่ยน method นี้ให้ตรวจ academic_calendar_overrides:
         | - holiday         => return null
         | - make_up_class   => return effective_day_of_week
         */

        $dayOfWeek = (int) $date->dayOfWeekIso; // 1=จันทร์ ... 7=อาทิตย์

        return $dayOfWeek >= 1 && $dayOfWeek <= 5
            ? $dayOfWeek
            : null;
    }

    private function buildAbsentWarningEventKey(
        int $termId,
        int $subjectId,
        int $studentId,
        int $threshold
    ): string {
        return sprintf(
            'attendance.absent.warning:term-%d:subject-%d:student-%d:threshold-%d',
            $termId,
            $subjectId,
            $studentId,
            $threshold
        );
    }

    private function buildNotificationBody(
        string $studentName,
        string $groupName,
        ?string $subjectCode,
        string $subjectName,
        float $absenceScore,
        int $threshold,
        int $absentCount,
        int $personalLeaveCount,
        int $sickLeaveCount,
        int $lateCount
    ): string {
        $subjectLabel = trim(($subjectCode ? "{$subjectCode} " : '') . $subjectName);

        return "นักเรียน {$studentName} กลุ่ม {$groupName} " .
            "มีผลเข้าเรียนรายวิชา {$subjectLabel} " .
            "เทียบเท่าขาด {$this->formatScore($absenceScore)} ครั้ง " .
            "ถึงเกณฑ์แจ้งเตือน {$threshold} ครั้ง " .
            "(ขาด {$absentCount}, ลากิจ {$personalLeaveCount}, ลาป่วย {$sickLeaveCount}, สาย {$lateCount}) " .
            "กรุณาติดตามดูแลนักเรียน";
    }

    private function formatScore(float $score): string
    {
        return rtrim(rtrim(number_format($score, 2), '0'), '.');
    }
}
