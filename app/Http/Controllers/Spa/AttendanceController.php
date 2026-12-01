<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\AttendanceRecord;
use App\Models\AttendanceSession;
use App\Models\ClassSchedule;
use App\Models\Student;
use App\Models\StudentEnrollment;
use App\Models\User;
use App\Services\AcademicCalendarService;
use App\Support\SchoolPeriodTime;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttendanceController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        abort_unless($user->canAccessTeacherAttendance(), 403);

        $date = $request->input('date', now(config('app.timezone', 'Asia/Bangkok'))->toDateString());
        $dateCarbon = $this->normalizeDate($date);
        $dayOfWeek = (int) $dateCarbon->dayOfWeekIso;

        $term = $this->findAcademicTermForDate($dateCarbon);

        if (! $term) {
            return response()->json([
                'date' => $dateCarbon->toDateString(),
                'day_of_week' => $dayOfWeek,
                'term' => null,
                'attendance_available' => false,
                'unavailable_reason_code' => 'outside_academic_term',
                'unavailable_message' => 'วันที่เลือกอยู่นอกช่วงเปิดภาคเรียน',
                'calendar_availability' => null,
                'schedules' => [],
            ]);
        }

        $calendarAvailability = $this->classAttendanceAvailability($term, $dateCarbon);

        if (! (bool) ($calendarAvailability['class_attendance_available'] ?? false)) {
            return response()->json([
                'date' => $dateCarbon->toDateString(),
                'day_of_week' => $dayOfWeek,
                'term' => $this->termPayload($term),
                'attendance_available' => false,
                'unavailable_reason_code' => 'calendar_unavailable',
                'unavailable_message' => $this->calendarUnavailableMessage($calendarAvailability),
                'calendar_availability' => $this->calendarAvailabilityPayload($calendarAvailability),
                'schedules' => [],
            ]);
        }

        $query = ClassSchedule::query()
            ->with([
                'academicTerm',
                'subject',
                'teacher',
                'studentGroups',
            ])
            ->where('academic_term_id', $term->id)
            ->where('day_of_week', $dayOfWeek)
            ->where('status', 'active');

        $this->applyTeacherScheduleScope($query, $user);

        $schedules = $query
            ->orderBy('period_start')
            ->orderBy('period_end')
            ->get();

        $schedules = $schedules->map(function ($schedule) use ($dateCarbon, $term) {
            $groupIds = $schedule->studentGroups
                ->pluck('id')
                ->values();

            $sessions = AttendanceSession::query()
                ->where('class_schedule_id', $schedule->id)
                ->whereDate('session_date', $dateCarbon->toDateString())
                ->where('period_start', $schedule->period_start)
                ->where('period_end', $schedule->period_end)
                ->whereIn('student_group_id', $groupIds)
                ->get();

            $mainSession = $sessions->sortByDesc(function ($session) {
                return match ($session->status) {
                    'locked' => 4,
                    'submitted' => 3,
                    'draft' => 2,
                    default => 1,
                };
            })->first();

            $schedule->attendance_status = $this->effectiveAttendanceStatus($mainSession);
            $schedule->attendance_can_edit = $mainSession?->can_edit ?? true;
            $schedule->attendance_session_id = $mainSession?->id;
            $schedule->attendance_submitted_at = $mainSession?->submitted_at;
            $schedule->attendance_locked_at = $this->effectiveAttendanceLockedAt($mainSession);

            $schedule->start_time = SchoolPeriodTime::periodStartTime(
                (int) $schedule->period_start,
                $schedule->academicTerm ?: $term
            );

            $schedule->end_time = SchoolPeriodTime::periodEndTime(
                (int) $schedule->period_end,
                $schedule->academicTerm ?: $term
            );

            $schedule->period_time_label = SchoolPeriodTime::timeLabel(
                (int) $schedule->period_start,
                (int) $schedule->period_end,
                $schedule->academicTerm ?: $term
            );

            $writeState = $this->attendanceWriteState(
                $schedule,
                $dateCarbon,
                $schedule->academicTerm ?: $term
            );

            $schedule->attendance_write_available = $writeState['available'];
            $schedule->attendance_write_reason_code = $writeState['reason_code'];
            $schedule->attendance_write_message = $writeState['message'];
            $schedule->period_is_current = $writeState['period_is_current'];
            $schedule->period_start_reached = $writeState['period_start_reached'];

            $schedule->studentGroups->transform(function ($group) use ($sessions, $writeState) {
                $groupSession = $sessions
                    ->where('student_group_id', $group->id)
                    ->first();

                $group->attendance_status = $this->effectiveAttendanceStatus($groupSession);
                $group->attendance_can_edit = $groupSession?->can_edit ?? true;
                $group->attendance_session_id = $groupSession?->id;
                $group->attendance_submitted_at = $groupSession?->submitted_at;
                $group->attendance_locked_at = $this->effectiveAttendanceLockedAt($groupSession);
                $group->attendance_write_available = $writeState['available'];
                $group->attendance_write_reason_code = $writeState['reason_code'];
                $group->attendance_write_message = $writeState['message'];

                return $group;
            });

            return $schedule;
        });

        return response()->json([
            'date' => $dateCarbon->toDateString(),
            'day_of_week' => $dayOfWeek,
            'term' => $this->termPayload($term),
            'attendance_available' => true,
            'unavailable_reason_code' => null,
            'unavailable_message' => null,
            'calendar_availability' => $this->calendarAvailabilityPayload($calendarAvailability),
            'schedules' => $schedules,
        ]);
    }

    public function students(Request $request, ClassSchedule $classSchedule)
    {
        $user = $request->user();

        abort_unless($user->canAccessTeacherAttendance(), 403);

        $request->validate([
            'student_group_id' => ['required', 'exists:student_groups,id'],
            'date' => ['nullable', 'date'],
        ]);

        $studentGroupId = (int) $request->student_group_id;
        $date = $request->input('date', now(config('app.timezone', 'Asia/Bangkok'))->toDateString());
        $dateCarbon = $this->normalizeDate($date);

        $classSchedule->loadMissing([
            'academicTerm',
            'subject',
            'teacher',
            'studentGroups',
        ]);

        abort_unless(
            $this->canAccessScheduleGroup($user, $classSchedule, $studentGroupId),
            403
        );

        $this->assertReadableAttendanceDate($classSchedule, $dateCarbon);

        $students = StudentEnrollment::query()
            ->with([
                'student',
                'student.studentGroup',
                'enrollmentStatus',
            ])
            ->where('academic_term_id', $classSchedule->academic_term_id)
            ->where('class_schedule_id', $classSchedule->id)
            ->where('student_group_id', $studentGroupId)
            ->whereNull('dropped_at')
            ->where(function ($query) {
                $query->whereDoesntHave('enrollmentStatus')
                    ->orWhereHas('enrollmentStatus', function ($query) {
                        $query->whereIn('code', [
                            'studying',
                            'enrolled',
                            'active',
                        ]);
                    });
            })
            ->orderBy(
                Student::select('student_code')
                    ->whereColumn('students.id', 'student_enrollments.student_id')
            )
            ->get()
            ->map(function ($enrollment) {
                $student = $enrollment->student;

                return [
                    'enrollment_id' => $enrollment->id,
                    'student_id' => $enrollment->student_id,
                    'student_code' => $student?->student_code,
                    'full_name' => $student?->full_name,
                    'photo' => $student?->photo,
                    'photo_url' => $student?->photo_url,
                    'student_group' => $student?->studentGroup?->short_name_th,
                ];
            });

        $session = AttendanceSession::query()
            ->with('records.student')
            ->where('class_schedule_id', $classSchedule->id)
            ->where('student_group_id', $studentGroupId)
            ->whereDate('session_date', $dateCarbon->toDateString())
            ->where('period_start', $classSchedule->period_start)
            ->where('period_end', $classSchedule->period_end)
            ->first();

        $classSchedule->start_time = SchoolPeriodTime::periodStartTime(
            (int) $classSchedule->period_start,
            $classSchedule->academicTerm
        );

        $classSchedule->end_time = SchoolPeriodTime::periodEndTime(
            (int) $classSchedule->period_end,
            $classSchedule->academicTerm
        );

        $classSchedule->period_time_label = SchoolPeriodTime::timeLabel(
            (int) $classSchedule->period_start,
            (int) $classSchedule->period_end,
            $classSchedule->academicTerm
        );

        $writeState = $this->attendanceWriteState(
            $classSchedule,
            $dateCarbon,
            $classSchedule->academicTerm
        );

        $session = $this->prepareAttendanceSessionForResponse($session);

        return response()->json([
            'class_schedule' => $classSchedule,
            'student_group_id' => $studentGroupId,
            'date' => $dateCarbon->toDateString(),
            'session' => $session,
            'students' => $students,
            'attendance_write_available' => $writeState['available'],
            'attendance_write_reason_code' => $writeState['reason_code'],
            'attendance_write_message' => $writeState['message'],
        ]);
    }

    public function storeSession(Request $request)
    {
        $user = $request->user();

        abort_unless($user->canAccessTeacherAttendance(), 403);

        $validated = $request->validate([
            'class_schedule_id' => ['required', 'exists:class_schedules,id'],
            'student_group_id' => ['required', 'exists:student_groups,id'],
            'session_date' => ['required', 'date'],
            'remark' => ['nullable', 'string'],
        ]);

        $classSchedule = ClassSchedule::with(['academicTerm', 'studentGroups'])
            ->findOrFail($validated['class_schedule_id']);

        abort_unless(
            $this->canAccessScheduleGroup(
                $user,
                $classSchedule,
                (int) $validated['student_group_id']
            ),
            403
        );

        $sessionDate = $this->normalizeDate($validated['session_date']);

        $this->assertWritableAttendanceDate($classSchedule, $sessionDate);

        $session = AttendanceSession::firstOrCreate(
            [
                'class_schedule_id' => $classSchedule->id,
                'student_group_id' => $validated['student_group_id'],
                'session_date' => $sessionDate->toDateString(),
                'period_start' => $classSchedule->period_start,
                'period_end' => $classSchedule->period_end,
            ],
            [
                'academic_term_id' => $classSchedule->academic_term_id,
                'subject_id' => $classSchedule->subject_id,
                'teacher_id' => $classSchedule->teacher_id,
                'started_at' => now(),
                'status' => 'draft',
                'remark' => $validated['remark'] ?? null,
                'created_by' => $user->id,
            ]
        );

        $session->load('records.student');

        return response()->json([
            'message' => 'สร้างรอบเช็คชื่อเรียบร้อย',
            'session' => $this->prepareAttendanceSessionForResponse($session),
        ]);
    }

    public function updateRecords(Request $request, AttendanceSession $attendanceSession)
    {
        $user = $request->user();

        abort_unless(
            $user->canEditAttendance() || $user->isProgrammer() || $user->isAdmin(),
            403
        );

        abort_unless(
            $attendanceSession->can_edit,
            403,
            'ไม่สามารถแก้ไขผลเช็คชื่อได้ เนื่องจากพ้นระยะเวลาที่กำหนดแล้ว'
        );

        $validated = $request->validate([
            'records' => ['required', 'array'],
            'records.*.student_id' => ['required', 'exists:students,id'],
            'records.*.attendance_status' => [
                'required',
                'in:present,late,personal_leave,sick_leave,absent',
            ],
            'records.*.checkin_time' => ['nullable', 'date_format:H:i'],
            'records.*.remark' => ['nullable', 'string'],
        ]);

        $classSchedule = ClassSchedule::with(['academicTerm', 'studentGroups'])
            ->findOrFail($attendanceSession->class_schedule_id);

        abort_unless(
            $this->canAccessScheduleGroup(
                $user,
                $classSchedule,
                (int) $attendanceSession->student_group_id
            ),
            403
        );

        $sessionDate = $this->normalizeDate($attendanceSession->session_date);

        $this->assertWritableAttendanceDate($classSchedule, $sessionDate);

        DB::transaction(function () use ($validated, $attendanceSession, $user) {
            foreach ($validated['records'] as $record) {
                AttendanceRecord::updateOrCreate(
                    [
                        'attendance_session_id' => $attendanceSession->id,
                        'student_id' => $record['student_id'],
                    ],
                    [
                        'attendance_status' => $record['attendance_status'],
                        'checkin_time' => $record['checkin_time'] ?? null,
                        'remark' => $record['remark'] ?? null,
                    ]
                );
            }

            $attendanceSession->update([
                'updated_by' => $user->id,
            ]);
        });

        $freshSession = $attendanceSession->fresh()->load('records.student');

        return response()->json([
            'message' => 'บันทึกผลเช็คชื่อเรียบร้อย',
            'session' => $this->prepareAttendanceSessionForResponse($freshSession),
        ]);
    }

    public function submit(Request $request, AttendanceSession $attendanceSession)
    {
        $user = $request->user();

        abort_unless(
            $user->canSubmitAttendance() || $user->isProgrammer() || $user->isAdmin(),
            403
        );

        abort_unless(
            $attendanceSession->can_edit,
            403,
            'ไม่สามารถส่งผลเช็คชื่อได้ เนื่องจากรายการนี้ถูกล็อกแล้วหรือพ้นระยะเวลาที่กำหนดแล้ว'
        );

        $classSchedule = ClassSchedule::with(['academicTerm', 'studentGroups'])
            ->findOrFail($attendanceSession->class_schedule_id);

        abort_unless(
            $this->canAccessScheduleGroup(
                $user,
                $classSchedule,
                (int) $attendanceSession->student_group_id
            ),
            403
        );

        $sessionDate = $this->normalizeDate($attendanceSession->session_date);

        $this->assertWritableAttendanceDate($classSchedule, $sessionDate);

        $preserveLockedStatus = $this->temporaryFullBackdateEnabled()
            && $attendanceSession->status === 'locked';

        $attendanceSession->forceFill([
            // โหมดชั่วคราวต้องไม่แก้สถานะ locked ในฐานข้อมูลถาวร
            // เมื่อปิดโหมด รายการเดิมจะกลับมาล็อกตามเดิมทันที
            'status' => $preserveLockedStatus ? 'locked' : 'submitted',
            'submitted_at' => $attendanceSession->submitted_at ?? now(),
            'ended_at' => now(),
            'updated_by' => $user->id,
        ])->save();

        $freshSession = $attendanceSession->fresh()->load('records.student');

        return response()->json([
            'message' => 'ส่งผลเช็คชื่อเรียบร้อย',
            'session' => $this->prepareAttendanceSessionForResponse($freshSession),
        ]);
    }

    private function applyTeacherScheduleScope(Builder $query, User $user): void
    {
        /*
        |--------------------------------------------------------------------------
        | Teacher SPA Scope
        |--------------------------------------------------------------------------
        |
        | หน้า /teacher/attendance เป็นบริบทของ "ครูผู้สอน"
        | ถ้า user มีหลาย role เช่น admin + teacher ให้ยึด teacher scope ก่อน
        | เพื่อไม่ให้ admin ที่เป็นครูเห็นคาบของครูทุกคนในหน้าเช็คชื่อ
        |
        */

        if ($user->isTeacher() && $user->teacher) {
            $query->where('teacher_id', $user->teacher->id);
            return;
        }

        if ($user->isProgrammer() || $user->isAdmin()) {
            return;
        }

        $query->whereRaw('1 = 0');
    }

    private function canAccessScheduleGroup(
        User $user,
        ClassSchedule $classSchedule,
        int $studentGroupId
    ): bool {
        /*
        |--------------------------------------------------------------------------
        | Teacher SPA Ownership Check
        |--------------------------------------------------------------------------
        |
        | ถ้า user เป็น admin + teacher ให้ตรวจ ownership แบบครูก่อน
        | ไม่ให้ใช้สิทธิ์ admin ข้าม ownership ในหน้าเช็คชื่อของครู
        |
        */

        if ($user->isTeacher() && $user->teacher) {
            if ((int) $classSchedule->teacher_id !== (int) $user->teacher->id) {
                return false;
            }

            return $classSchedule
                ->studentGroups()
                ->where('student_groups.id', $studentGroupId)
                ->exists();
        }

        if ($user->isProgrammer() || $user->isAdmin()) {
            return true;
        }

        return false;
    }

    private function assertReadableAttendanceDate(
        ClassSchedule $classSchedule,
        Carbon $date
    ): void {
        $term = $classSchedule->academicTerm;

        abort_unless($term, 422, 'ไม่พบข้อมูลภาคเรียนของตารางสอนนี้');

        $this->assertDateWithinTerm($term, $date);
        $this->assertScheduleDateMatches($classSchedule, $date);
        $this->assertClassAttendanceAvailable($term, $date);
    }

    private function assertWritableAttendanceDate(
        ClassSchedule $classSchedule,
        Carbon $date
    ): void {
        $term = $classSchedule->academicTerm;

        abort_unless($term, 422, 'ไม่พบข้อมูลภาคเรียนของตารางสอนนี้');

        $this->assertDateWithinTerm($term, $date);
        $this->assertScheduleDateMatches($classSchedule, $date);
        $this->assertClassAttendanceAvailable($term, $date);
        $this->assertNotFutureAttendanceDate($date);
        $this->assertPeriodHasStartedForToday($classSchedule, $term, $date);
    }

    private function assertDateWithinTerm(AcademicTerm $term, Carbon $date): void
    {
        $startDate = $term->start_date
            ? Carbon::parse($term->start_date)->startOfDay()
            : null;

        $endDate = $term->end_date
            ? Carbon::parse($term->end_date)->startOfDay()
            : null;

        abort_if(
            $startDate && $date->lt($startDate),
            422,
            'วันที่เลือกอยู่ก่อนวันเปิดภาคเรียน'
        );

        abort_if(
            $endDate && $date->gt($endDate),
            422,
            'วันที่เลือกอยู่หลังวันสิ้นสุดภาคเรียน'
        );
    }

    private function assertScheduleDateMatches(ClassSchedule $classSchedule, Carbon $date): void
    {
        abort_if(
            (int) $classSchedule->day_of_week !== (int) $date->dayOfWeekIso,
            422,
            'วันที่เลือกไม่ตรงกับวันเรียนของตารางสอนนี้'
        );
    }

    private function assertClassAttendanceAvailable(AcademicTerm $term, Carbon $date): void
    {
        $availability = $this->classAttendanceAvailability($term, $date);

        abort_unless(
            (bool) ($availability['class_attendance_available'] ?? false),
            422,
            $this->calendarUnavailableMessage($availability)
        );
    }

    private function assertNotFutureAttendanceDate(Carbon $date): void
    {
        $today = $this->today();

        abort_if(
            $date->gt($today),
            422,
            'ไม่สามารถเช็คชื่อล่วงหน้าได้'
        );
    }

    private function assertPeriodHasStartedForToday(
        ClassSchedule $classSchedule,
        AcademicTerm $term,
        Carbon $date
    ): void {
        $today = $this->today();

        if (! $date->isSameDay($today)) {
            return;
        }

        $periodStartTime = SchoolPeriodTime::periodStartTime(
            (int) $classSchedule->period_start,
            $term
        );

        abort_unless(
            SchoolPeriodTime::hasPeriodStarted(
                (int) $classSchedule->period_start,
                (int) $classSchedule->period_end,
                $term,
                $date,
                now(config('app.timezone', 'Asia/Bangkok'))
            ),
            422,
            $periodStartTime
                ? "ยังไม่ถึงเวลาเช็คชื่อคาบนี้ สามารถเช็คชื่อได้ตั้งแต่เวลา {$periodStartTime} เป็นต้นไป"
                : 'ยังไม่ถึงเวลาเช็คชื่อคาบนี้'
        );
    }

    private function attendanceWriteState(
        ClassSchedule $classSchedule,
        Carbon $date,
        AcademicTerm $term
    ): array {
        $today = $this->today();
        $periodIsCurrent = SchoolPeriodTime::isWithinPeriodRange(
            (int) $classSchedule->period_start,
            (int) $classSchedule->period_end,
            $term,
            $date,
            now(config('app.timezone', 'Asia/Bangkok'))
        );

        $periodStartReached = ! $date->isSameDay($today)
            || SchoolPeriodTime::hasPeriodStarted(
                (int) $classSchedule->period_start,
                (int) $classSchedule->period_end,
                $term,
                $date,
                now(config('app.timezone', 'Asia/Bangkok'))
            );

        if ($date->gt($today)) {
            return [
                'available' => false,
                'reason_code' => 'future_date',
                'message' => 'ไม่สามารถเช็คชื่อล่วงหน้าได้',
                'period_is_current' => false,
                'period_start_reached' => false,
            ];
        }

        if (! $periodStartReached) {
            $periodStartTime = SchoolPeriodTime::periodStartTime(
                (int) $classSchedule->period_start,
                $term
            );

            return [
                'available' => false,
                'reason_code' => 'period_not_started',
                'message' => $periodStartTime
                    ? "ยังไม่ถึงเวลาเช็คชื่อคาบนี้ สามารถเช็คชื่อได้ตั้งแต่เวลา {$periodStartTime} เป็นต้นไป"
                    : 'ยังไม่ถึงเวลาเช็คชื่อคาบนี้',
                'period_is_current' => false,
                'period_start_reached' => false,
            ];
        }

        return [
            'available' => true,
            'reason_code' => null,
            'message' => null,
            'period_is_current' => $periodIsCurrent,
            'period_start_reached' => true,
        ];
    }

    private function findAcademicTermForDate(Carbon $date): ?AcademicTerm
    {
        return AcademicTerm::query()
            ->with('academicYear')
            ->where('is_active', true)
            ->whereDate('start_date', '<=', $date->toDateString())
            ->whereDate('end_date', '>=', $date->toDateString())
            ->orderByDesc('is_current')
            ->orderByDesc('id')
            ->first();
    }

    private function classAttendanceAvailability(
        AcademicTerm $term,
        Carbon $date
    ): array {
        return app(AcademicCalendarService::class)
            ->getClassAttendanceAvailability($term, $date);
    }

    private function calendarUnavailableMessage(array $availability): string
    {
        $event = $availability['event'] ?? null;

        if ($event) {
            $title = $event->title ?: $event->event_type_label;

            return $title
                ? "วันนี้ไม่เปิดเช็คชื่อเข้าเรียน: {$title}"
                : 'วันนี้ไม่เปิดเช็คชื่อเข้าเรียน';
        }

        return 'วันนี้ไม่ใช่วันเรียนสำหรับการเช็คชื่อเข้าเรียน';
    }

    private function calendarAvailabilityPayload(array $availability): array
    {
        $event = $availability['event'] ?? null;

        return [
            'is_school_day' => (bool) ($availability['is_school_day'] ?? false),
            'class_attendance_available' => (bool) ($availability['class_attendance_available'] ?? false),
            'source' => $availability['source'] ?? null,
            'event' => $event ? [
                'id' => $event->id,
                'event_date' => optional($event->event_date)->toDateString(),
                'event_type' => $event->event_type,
                'event_type_label' => $event->event_type_label,
                'title' => $event->title,
                'description' => $event->description,
                'is_school_day' => (bool) $event->is_school_day,
                'affects_class_attendance' => (bool) $event->affects_class_attendance,
                'affects_morning_assembly' => (bool) $event->affects_morning_assembly,
            ] : null,
        ];
    }

    private function termPayload(AcademicTerm $term): array
    {
        return [
            'id' => $term->id,
            'term' => $term->term,
            'label' => $term->display_name,
            'start_date' => optional($term->start_date)->toDateString(),
            'end_date' => optional($term->end_date)->toDateString(),
            'period_start_time' => $term->period_start_time,
            'period_duration_minutes' => $term->period_duration_minutes,
        ];
    }

    private function temporaryFullBackdateEnabled(): bool
    {
        return (bool) config(
            'smartcare.attendance.temporary_full_backdate_enabled',
            false
        );
    }

    private function effectiveAttendanceStatus(?AttendanceSession $session): ?string
    {
        if (! $session) {
            return null;
        }

        if (
            $this->temporaryFullBackdateEnabled()
            && $session->status === 'locked'
        ) {
            return 'submitted';
        }

        return $session->status;
    }

    private function effectiveAttendanceLockedAt(?AttendanceSession $session)
    {
        if (! $session) {
            return null;
        }

        return $this->temporaryFullBackdateEnabled()
            ? null
            : $session->locked_at;
    }

    private function prepareAttendanceSessionForResponse(
        ?AttendanceSession $session
    ): ?AttendanceSession {
        if (! $session) {
            return null;
        }

        if (
            $this->temporaryFullBackdateEnabled()
            && $session->status === 'locked'
        ) {
            /*
            | เปลี่ยนเฉพาะ object ที่ส่งกลับ Frontend ไม่บันทึกลงฐานข้อมูล
            | เพื่อให้ UI ไม่มองว่า session ถูกล็อกในช่วงผ่อนผันชั่วคราว
            */
            $session->setAttribute('status', 'submitted');
            $session->setAttribute('locked_at', null);
        }

        return $session;
    }

    private function normalizeDate(Carbon|string $date): Carbon
    {
        return $date instanceof Carbon
            ? $date->copy()->startOfDay()
            : Carbon::parse($date, config('app.timezone', 'Asia/Bangkok'))->startOfDay();
    }

    private function today(): Carbon
    {
        return now(config('app.timezone', 'Asia/Bangkok'))->startOfDay();
    }
}
