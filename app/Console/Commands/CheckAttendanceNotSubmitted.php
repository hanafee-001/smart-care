<?php

namespace App\Console\Commands;

use App\Models\AcademicTerm;
use App\Models\AttendanceSession;
use App\Models\ClassSchedule;
use App\Models\NotificationEventLog;
use App\Services\Notifications\SmartCareNotificationService;
use Carbon\Carbon;
use Illuminate\Console\Command;
use App\Support\ThaiDate;

class CheckAttendanceNotSubmitted extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'smartcare:check-attendance-not-submitted
        {--date= : วันที่ต้องการตรวจ รูปแบบ YYYY-MM-DD}
        {--force : ส่งซ้ำแม้เคยมี log แล้ว ใช้สำหรับทดสอบหรือส่งซ้ำแบบจำเป็น}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'ตรวจตารางสอนที่ยังไม่ส่งผลเช็คชื่อ และส่ง In-App/Web Push Notification ให้ครูผู้สอน';

    /**
     * Execute the console command.
     *
     * @return int
     */
    public function handle(SmartCareNotificationService $notificationService): int
    {
        $timezone = config('app.timezone', 'Asia/Bangkok');

        $date = $this->option('date')
            ? Carbon::parse($this->option('date'), $timezone)->startOfDay()
            : now($timezone)->startOfDay();

        $force = (bool) $this->option('force');

        $notificationTypeCode = 'attendance.session.not_submitted';
        $ruleCode = 'attendance.not_submitted.daily';

        $databaseRuleEnabled = $notificationService->isRuleEnabled(
            notificationTypeCode: $notificationTypeCode,
            recipientRole: 'teacher',
            channel: 'database',
            timingType: 'scheduled'
        );

        $webPushRuleEnabled = $notificationService->isRuleEnabled(
            notificationTypeCode: $notificationTypeCode,
            recipientRole: 'teacher',
            channel: 'webpush',
            timingType: 'scheduled'
        );

        if (!$databaseRuleEnabled && !$webPushRuleEnabled) {
            $this->warn('Notification rule is disabled: attendance.session.not_submitted / teacher / database หรือ webpush / scheduled');

            return self::SUCCESS;
        }

        $channels = collect([
            $databaseRuleEnabled ? 'database' : null,
            $webPushRuleEnabled ? 'webpush' : null,
        ])->filter()->values()->all();

        $teachingDayOfWeek = $this->resolveTeachingDay($date);

        if (is_null($teachingDayOfWeek)) {
            $this->info('วันนี้ไม่ใช่วันเรียนตามระบบปัจจุบัน จึงไม่ตรวจการส่งผลเช็คชื่อ');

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

        $schedules = ClassSchedule::query()
            ->with([
                'academicTerm.academicYear',
                'subject',
                'teacher.user',
                'studentGroups',
            ])
            ->where('academic_term_id', $term->id)
            ->where('day_of_week', $teachingDayOfWeek)
            ->where('is_active', true)
            ->where('status', 'active')
            ->whereHas('teacher', function ($query) {
                $query->where('is_active', true)
                    ->whereNotNull('user_id');
            })
            ->orderBy('period_start')
            ->orderBy('period_end')
            ->get();

        $checked = 0;
        $sent = 0;
        $skipped = 0;
        $submitted = 0;

        foreach ($schedules as $schedule) {
            $teacher = $schedule->teacher;
            $teacherUser = $teacher?->user;

            if (!$teacher || !$teacherUser) {
                $skipped++;
                continue;
            }

            if ($schedule->studentGroups->isEmpty()) {
                $skipped++;
                continue;
            }

            foreach ($schedule->studentGroups as $studentGroup) {
                $checked++;

                $hasSubmittedSession = AttendanceSession::query()
                    ->where('academic_term_id', $term->id)
                    ->where('class_schedule_id', $schedule->id)
                    ->where('student_group_id', $studentGroup->id)
                    ->whereDate('session_date', $date->toDateString())
                    ->where('period_start', $schedule->period_start)
                    ->where('period_end', $schedule->period_end)
                    ->where(function ($query) {
                        $query->whereNotNull('submitted_at')
                            ->orWhereIn('status', ['submitted', 'locked']);
                    })
                    ->exists();

                if ($hasSubmittedSession) {
                    $submitted++;
                    continue;
                }

                $eventKey = $this->buildAttendanceNotSubmittedEventKey(
                    date: $date,
                    scheduleId: $schedule->id,
                    studentGroupId: $studentGroup->id
                );

                $sendKey = $force
                    ? 'scheduled:force:' . now($timezone)->format('YmdHis')
                    : 'scheduled';

                $alreadySent = NotificationEventLog::query()
                    ->where('event_key', $eventKey)
                    ->where('send_key', 'scheduled')
                    ->exists();

                if ($alreadySent && !$force) {
                    $skipped++;
                    continue;
                }

                $subjectCode = $schedule->subject?->subject_code;
                $subjectName = $schedule->subject?->name_th ?? 'ไม่ระบุรายวิชา';

                $groupName = $studentGroup->short_name_th
                    ?? $studentGroup->name_th
                    ?? "กลุ่มเรียน #{$studentGroup->id}";

                // $dateLabel = $date->format('d/m/Y');
                // \Carbon\Carbon::parse($date)->format('Y-m-d');
                $dateLabel = ThaiDate::fullDate($date);
                $sessionDate = $date->format('Y-m-d');

                $title = 'แจ้งเตือน: ยังไม่ส่งผลเช็คชื่อ';

                $body = trim(
                    "รายวิชา {$subjectCode} {$subjectName} " .
                        "คาบ {$schedule->period_start}-{$schedule->period_end} " .
                        "กลุ่ม {$groupName} วันที่ {$dateLabel} ยังไม่ได้ส่งผลเช็คชื่อ"
                );

                // $linkUrl = '/teacher/attendance?date=' . $date->toDateString();
                $linkUrl = "/teacher/attendance"
                    . "?date={$sessionDate}"
                    . "&class_schedule_id={$schedule->id}"
                    . "&student_group_id={$studentGroup->id}"
                    . "&period_start={$schedule->period_start}"
                    . "&period_end={$schedule->period_end}";

                $payload = [
                    'rule_code' => $ruleCode,
                    'event_key' => $eventKey,
                    'send_key' => $sendKey,
                    'event_date' => $date->toDateString(),
                    'academic_term_id' => $term->id,
                    'class_schedule_id' => $schedule->id,
                    'student_group_id' => $studentGroup->id,
                    'teacher_id' => $teacher->id,
                    'subject_id' => $schedule->subject_id,
                    'period_start' => $schedule->period_start,
                    'period_end' => $schedule->period_end,
                    'channels' => $channels,
                ];

                $message = $notificationService->sendAttendanceNotSubmittedReminderToTeacher(
                    teacherUser: $teacherUser,
                    title: $title,
                    body: $body,
                    linkUrl: $linkUrl,
                    targetPayload: $payload,
                    triggerSource: 'scheduled',
                    channels: $channels
                );

                NotificationEventLog::create([
                    'notification_message_id' => $message->id,
                    'parent_message_id' => null,
                    'notification_type_code' => $notificationTypeCode,
                    'rule_code' => $ruleCode,
                    'event_key' => $eventKey,
                    'send_key' => $sendKey,
                    'trigger_source' => 'scheduled',
                    'dedupe_strategy' => $force ? 'force' : 'once',
                    'event_date' => $date->toDateString(),
                    'source_type' => ClassSchedule::class,
                    'source_id' => $schedule->id,
                    'academic_term_id' => $term->id,
                    'class_schedule_id' => $schedule->id,
                    'student_group_id' => $studentGroup->id,
                    'student_id' => null,
                    'teacher_id' => $teacher->id,
                    'subject_id' => $schedule->subject_id,
                    'sent_at' => now($timezone),
                    'payload' => $payload,
                ]);

                $sent++;
            }
        }

        $this->info("วันที่ตรวจ: {$date->toDateString()}");
        $this->info("ตรวจทั้งหมด {$checked} รายการ");
        $this->info("ส่งแล้ว {$submitted} รายการ");
        $this->info("ส่งแจ้งเตือน {$sent} รายการ");
        $this->info("ข้าม {$skipped} รายการ");

        return self::SUCCESS;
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

        return $dayOfWeek >= 1 && $dayOfWeek <= 5 ? $dayOfWeek : null;
    }

    private function buildAttendanceNotSubmittedEventKey(
        Carbon $date,
        int $scheduleId,
        int $studentGroupId
    ): string {
        return sprintf(
            'attendance.not_submitted:%s:schedule-%d:group-%d',
            $date->toDateString(),
            $scheduleId,
            $studentGroupId
        );
    }
}
