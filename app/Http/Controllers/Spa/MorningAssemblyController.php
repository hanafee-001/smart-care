<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\MorningAssemblyGroupSetting;
use App\Models\MorningAssemblyRecord;
use App\Models\MorningAssemblySession;
use App\Models\MorningAssemblyStudentExemption;
use App\Models\Student;
use App\Models\StudentGroup;
use App\Models\User;
use App\Services\AcademicCalendarService;
// use App\Services\Attendance\AttendanceCalculationService;
use App\Services\MorningAssembly\MorningAssemblyReportService;
// use App\Support\ThaiDate;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MorningAssemblyController extends Controller
{
    public function index(Request $request, AcademicCalendarService $calendarService)
    {
        $user = $request->user();

        abort_unless($user->isTeacher() && $user->teacher, 403);

        $term = $this->currentActiveTerm();

        $date = Carbon::parse(
            $request->input('date', now()->toDateString())
        )->toDateString();

        $availability = $this->morningAssemblyAvailability(
            $term,
            $date,
            $calendarService
        );

        $groups = $this->advisorGroups($user);

        $groupIds = $groups->pluck('id')->values();

        $settings = MorningAssemblyGroupSetting::query()
            ->where('academic_term_id', $term->id)
            ->whereIn('student_group_id', $groupIds)
            ->get()
            ->keyBy('student_group_id');

        $sessions = MorningAssemblySession::query()
            ->where('academic_term_id', $term->id)
            ->whereDate('session_date', $date)
            ->whereIn('student_group_id', $groupIds)
            ->get()
            ->keyBy('student_group_id');

        $groups = $groups->map(function (StudentGroup $group) use ($settings, $sessions, $availability) {
            $setting = $settings->get($group->id);
            $session = $sessions->get($group->id);
            $groupWrite = $this->applyMorningAssemblyGroupSettingAvailability($availability, $setting);

            return array_merge(
                [
                    'id' => $group->id,
                    'group_code' => $group->group_code,
                    'name_th' => $group->name_th,
                    'short_name_th' => $group->short_name_th,
                    'education_level_id' => $group->education_level_id,
                    'department_id' => $group->department_id,
                    'program_id' => $group->program_id,
                    'room' => $group->room,
                    'status' => $group->status,
                    'morning_assembly_setting' => $this->groupSettingResource($setting),
                    'morning_assembly_session' => $session ? $this->sessionResource($session) : null,
                ],
                $this->writeAvailabilityResource($groupWrite)
            );
        })->values();

        return response()->json(array_merge(
            [
                'term' => $this->termResource($term),
                'date' => $date,
                'day_of_week' => Carbon::parse($date)->dayOfWeekIso,
                'calendar' => $this->calendarResource($availability['calendar']),
                'groups' => $groups,
            ],
            $this->availabilityResource($availability),
            $this->writeAvailabilityResource($availability)
        ));
    }

    private function advisorGroups(User $user)
    {
        return $user->teacher
            ->advisingGroups()
            ->with([
                'department',
                'program',
                'educationLevel',
                'entryAcademicYear',
            ])
            ->where('student_groups.is_active', true)
            ->where('student_groups.status', 'studying')
            ->orderBy('student_groups.education_level_id')
            ->orderBy('student_groups.group_code')
            ->get();
    }

    private function termLabel(AcademicTerm $term): string
    {
        $termNo = $term->term_no ?? $term->term ?? '-';
        $year = $term->academicYear?->year
            ?? $term->academicYear?->name_th
            ?? '';

        return trim("ภาคเรียนที่ {$termNo}/{$year}", '/');
    }


    private function temporaryFullBackdateEnabled(): bool
    {
        return (bool) config(
            'smartcare.morning_assembly.temporary_full_backdate_enabled',
            false
        );
    }

    private function currentActiveTerm(): AcademicTerm
    {
        $term = AcademicTerm::query()
            ->where('is_current', true)
            ->where('is_active', true)
            ->first();

        abort_unless($term, 404, 'ไม่พบภาคเรียนปัจจุบัน');

        return $term;
    }

    private function termResource(AcademicTerm $term): array
    {
        return [
            'id' => $term->id,
            'academic_year_id' => $term->academic_year_id,
            'term' => $term->term ?? $term->term_no ?? null,
            'term_no' => $term->term_no ?? $term->term ?? null,
            'start_date' => optional($term->start_date)->toDateString(),
            'end_date' => optional($term->end_date)->toDateString(),
            'label' => $this->termLabel($term),
        ];
    }

    private function groupSettingResource(?MorningAssemblyGroupSetting $setting): array
    {
        return [
            'id' => $setting?->id,
            'is_required' => $setting ? (bool) $setting->is_required : true,
            'exempt_type' => $setting?->exempt_type,
            'exempt_type_label' => $setting?->exempt_type_label,
            'note' => $setting?->note,
            'managed_by' => $setting?->managed_by,
        ];
    }

    private function sessionResource(MorningAssemblySession $session): array
    {
        $temporarilyUnlocked = $this->temporaryFullBackdateEnabled()
            && $session->status === 'locked';

        return [
            'id' => $session->id,
            'session_date' => optional($session->session_date)->toDateString(),
            'week_no' => $session->week_no,
            // เปลี่ยนเฉพาะค่าที่ส่งให้ Frontend ไม่แก้สถานะจริงในฐานข้อมูล
            'status' => $temporarilyUnlocked ? 'submitted' : $session->status,
            'status_label' => $temporarilyUnlocked
                ? 'ส่งผลแล้ว'
                : $session->status_label,
            'submitted_at' => $session->submitted_at,
            'locked_at' => $temporarilyUnlocked ? null : $session->locked_at,
            'can_edit' => $session->status !== 'cancelled'
                && ($temporarilyUnlocked || $session->status !== 'locked'),
            'is_locked' => $temporarilyUnlocked
                ? false
                : $session->status === 'locked',
            'remark' => $session->remark,
        ];
    }

    private function isDateInTerm(AcademicTerm $term, string|Carbon $date): bool
    {
        $date = $date instanceof Carbon
            ? $date->copy()->startOfDay()
            : Carbon::parse($date)->startOfDay();

        $startDate = $term->start_date
            ? Carbon::parse($term->start_date)->startOfDay()
            : null;

        $endDate = $term->end_date
            ? Carbon::parse($term->end_date)->startOfDay()
            : null;

        if ($startDate && $date->lt($startDate)) {
            return false;
        }

        if ($endDate && $date->gt($endDate)) {
            return false;
        }

        return true;
    }

    private function morningAssemblyAvailability(
        AcademicTerm $term,
        string|Carbon $date,
        AcademicCalendarService $calendarService
    ): array {
        $date = $date instanceof Carbon
            ? $date->copy()->startOfDay()
            : Carbon::parse($date)->startOfDay();

        $calendar = $calendarService->getMorningAssemblyAvailability($term, $date);
        $isInTerm = $this->isDateInTerm($term, $date);
        $isFutureDate = $date->gt(now()->startOfDay());

        $assemblyAvailable = $isInTerm && (bool) ($calendar['morning_assembly_available'] ?? false);
        $writeAvailable = $assemblyAvailable && ! $isFutureDate;

        $reasonCode = null;
        $message = null;

        if (! $isInTerm) {
            $reasonCode = 'outside_term';
            $message = 'วันที่เลือกยังไม่อยู่ในช่วงเปิดภาคเรียน';
        } elseif (! (bool) ($calendar['morning_assembly_available'] ?? false)) {
            $event = $calendar['event'] ?? null;
            $reasonCode = $event?->event_type ?: 'not_school_day';
            $message = $event?->title
                ? $event->title
                : 'วันนี้เป็นวันหยุดหรือไม่มีการเข้าแถวหน้าเสาธง';
        }

        $writeReasonCode = $reasonCode;
        $writeMessage = $message;

        if ($assemblyAvailable && $isFutureDate) {
            $writeReasonCode = 'future_date';
            $writeMessage = 'ไม่สามารถเช็คชื่อหน้าเสาธงล่วงหน้าได้';
        }

        return [
            'is_in_term' => $isInTerm,
            'is_future_date' => $isFutureDate,
            'assembly_available' => $assemblyAvailable,
            'unavailable_reason_code' => $reasonCode,
            'unavailable_message' => $message,
            'assembly_write_available' => $writeAvailable,
            'assembly_write_reason_code' => $writeReasonCode,
            'assembly_write_message' => $writeMessage,
            'calendar' => $calendar,
        ];
    }

    private function applyMorningAssemblyGroupSettingAvailability(
        array $availability,
        ?MorningAssemblyGroupSetting $setting
    ): array {
        if ($setting && ! $setting->is_required) {
            $message = $setting->exempt_type_label
                ? "กลุ่มนี้ไม่ต้องเข้าแถวหน้าเสาธง: {$setting->exempt_type_label}"
                : 'กลุ่มนี้ไม่ต้องเข้าแถวหน้าเสาธงในภาคเรียนนี้';

            if ($setting->note) {
                $message .= " ({$setting->note})";
            }

            return array_merge($availability, [
                'assembly_write_available' => false,
                'assembly_write_reason_code' => 'group_exempted',
                'assembly_write_message' => $message,
            ]);
        }

        return $availability;
    }

    private function availabilityResource(array $availability): array
    {
        return [
            'assembly_available' => (bool) $availability['assembly_available'],
            'unavailable_reason_code' => $availability['unavailable_reason_code'],
            'unavailable_message' => $availability['unavailable_message'],
            'is_in_term' => (bool) $availability['is_in_term'],
            'is_future_date' => (bool) $availability['is_future_date'],
        ];
    }

    private function writeAvailabilityResource(array $availability): array
    {
        return [
            'assembly_write_available' => (bool) $availability['assembly_write_available'],
            'assembly_write_reason_code' => $availability['assembly_write_reason_code'],
            'assembly_write_message' => $availability['assembly_write_message'],
        ];
    }

    private function calendarResource(array $calendar): array
    {
        $event = $calendar['event'] ?? null;

        return [
            'is_school_day' => (bool) ($calendar['is_school_day'] ?? false),
            'morning_assembly_available' => (bool) ($calendar['morning_assembly_available'] ?? false),
            'source' => $calendar['source'] ?? null,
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

    private function abortUnlessMorningAssemblyWriteAvailable(
        AcademicTerm $term,
        string|Carbon $date,
        AcademicCalendarService $calendarService,
        ?MorningAssemblyGroupSetting $setting = null
    ): void {
        $availability = $this->morningAssemblyAvailability($term, $date, $calendarService);
        $availability = $this->applyMorningAssemblyGroupSettingAvailability($availability, $setting);

        abort_unless(
            (bool) $availability['assembly_write_available'],
            422,
            $availability['assembly_write_message']
                ?: $availability['unavailable_message']
                ?: 'วันนี้ไม่เปิดให้เช็คชื่อหน้าเสาธง'
        );
    }

    public function students(
        Request $request,
        StudentGroup $group,
        AcademicCalendarService $calendarService
    ) {
        $user = $request->user();

        abort_unless($user->isTeacher() && $user->teacher, 403);

        $this->authorizeAdvisorGroup($user->teacher, (int) $group->id);

        $term = $this->currentActiveTerm();

        $date = Carbon::parse(
            $request->input('date', now()->toDateString())
        )->toDateString();

        $availability = $this->morningAssemblyAvailability(
            $term,
            $date,
            $calendarService
        );

        $group->load([
            'department:id,name_th,short_name_th',
            'program:id,name_th,short_name_th',
            'educationLevel:id,name_th,short_name_th',
            'entryAcademicYear:id,name_th',
        ]);

        $setting = MorningAssemblyGroupSetting::query()
            ->where('academic_term_id', $term->id)
            ->where('student_group_id', $group->id)
            ->first();

        $groupWrite = $this->applyMorningAssemblyGroupSettingAvailability($availability, $setting);

        $session = MorningAssemblySession::query()
            ->where('academic_term_id', $term->id)
            ->where('student_group_id', $group->id)
            ->whereDate('session_date', $date)
            ->first();

        $records = collect();

        if ($session) {
            $records = MorningAssemblyRecord::query()
                ->where('morning_assembly_session_id', $session->id)
                ->get()
                ->keyBy('student_id');
        }

        $exemptions = MorningAssemblyStudentExemption::query()
            ->where('academic_term_id', $term->id)
            ->where('student_group_id', $group->id)
            ->activeForDate($date)
            ->get()
            ->keyBy('student_id');

        $students = Student::query()
            ->where('student_group_id', $group->id)
            ->where('is_active', true)
            ->where('status', 'studying')
            ->orderBy('student_code')
            ->get()
            ->map(function (Student $student) use ($records, $exemptions) {
                $record = $records->get($student->id);
                $exemption = $exemptions->get($student->id);

                return [
                    'id' => $student->id,
                    'student_code' => $student->student_code,
                    'prefix' => $student->prefix,
                    'first_name' => $student->first_name,
                    'last_name' => $student->last_name,
                    'full_name' => $student->full_name,
                    'gender' => $student->gender,
                    'gender_label' => $student->gender_label,
                    'photo_url' => $student->photo_url,

                    'record' => $record ? [
                        'id' => $record->id,
                        'status' => $record->status,
                        'status_label' => $record->status_label,
                        'checked_at' => $record->checked_at,
                        'remark' => $record->remark,
                    ] : null,

                    'exemption' => $exemption ? [
                        'id' => $exemption->id,
                        'exempt_type' => $exemption->exempt_type,
                        'exempt_type_label' => $exemption->exempt_type_label,
                        'reason' => $exemption->reason,
                        'start_date' => optional($exemption->start_date)->toDateString(),
                        'end_date' => optional($exemption->end_date)->toDateString(),
                    ] : null,

                    'is_exempted' => (bool) $exemption,
                ];
            })
            ->values();

        return response()->json(array_merge(
            [
                'term' => $this->termResource($term),
                'date' => $date,
                'day_of_week' => Carbon::parse($date)->dayOfWeekIso,
                'calendar' => $this->calendarResource($availability['calendar']),
                'group' => array_merge([
                    'id' => $group->id,
                    'group_code' => $group->group_code,
                    'name_th' => $group->name_th,
                    'short_name_th' => $group->short_name_th,
                    'education_level_id' => $group->education_level_id,
                    'department_id' => $group->department_id,
                    'program_id' => $group->program_id,
                    'room' => $group->room,
                    'status' => $group->status,
                ], $this->writeAvailabilityResource($groupWrite)),
                'setting' => $this->groupSettingResource($setting),
                'session' => $session ? $this->sessionResource($session) : null,
                'students' => $students,
            ],
            $this->availabilityResource($availability),
            $this->writeAvailabilityResource($groupWrite)
        ));
    }

    private function authorizeAdvisorGroup($teacher, int $studentGroupId): void
    {
        $canAccess = $teacher->advisingGroups()
            ->where('student_groups.id', $studentGroupId)
            ->exists();

        abort_unless(
            $canAccess,
            403,
            'คุณไม่มีสิทธิ์เข้าถึงกลุ่มเรียนนี้ หรือไม่ได้เป็นครูที่ปรึกษาของกลุ่มนี้'
        );
    }

    public function storeSession(Request $request, AcademicCalendarService $calendarService)
    {
        $user = $request->user();

        abort_unless(
            $user->isTeacher() && $user->teacher,
            403,
            'บัญชีนี้ไม่ใช่บัญชีครู หรือยังไม่ได้ผูกข้อมูลครู'
        );

        $validated = $request->validate([
            'student_group_id' => ['required', 'integer', 'exists:student_groups,id'],
            'date' => ['required', 'date'],
        ]);

        $term = $this->currentActiveTerm();

        $group = StudentGroup::query()->findOrFail($validated['student_group_id']);

        $this->authorizeAdvisorGroup($user->teacher, (int) $group->id);

        $date = Carbon::parse($validated['date'])->toDateString();

        $setting = MorningAssemblyGroupSetting::query()
            ->where('academic_term_id', $term->id)
            ->where('student_group_id', $group->id)
            ->first();

        $this->abortUnlessMorningAssemblyWriteAvailable(
            $term,
            $date,
            $calendarService,
            $setting
        );

        $session = MorningAssemblySession::query()->firstOrCreate(
            [
                'academic_term_id' => $term->id,
                'student_group_id' => $group->id,
                'session_date' => $date,
            ],
            [
                'week_no' => $calendarService->calculateWeekNo($term, $date),
                'status' => 'draft',
                'created_by' => $user->id,
                'updated_by' => $user->id,
            ]
        );

        if ($session->status === 'cancelled') {
            abort(422, 'รายการเช็คชื่อนี้ถูกงดเช็คแล้ว');
        }

        if (
            $session->status === 'locked'
            && ! $this->temporaryFullBackdateEnabled()
        ) {
            abort(423, 'รายการเช็คชื่อนี้ถูกล็อกแล้ว');
        }

        return response()->json([
            'message' => 'เปิดรายการเช็คชื่อหน้าเสาธงเรียบร้อย',
            'session' => $this->sessionResource($session),
        ]);
    }

    public function submit(
        Request $request,
        MorningAssemblySession $session,
        AcademicCalendarService $calendarService
    ) {
        $user = $request->user();

        abort_unless(
            $user->isTeacher() && $user->teacher,
            403,
            'บัญชีนี้ไม่ใช่บัญชีครู หรือยังไม่ได้ผูกข้อมูลครู'
        );

        $this->authorizeAdvisorGroup($user->teacher, (int) $session->student_group_id);

        abort_if(
            $session->status === 'locked'
                && ! $this->temporaryFullBackdateEnabled(),
            423,
            'รายการเช็คชื่อนี้ถูกล็อกแล้ว'
        );
        abort_if($session->status === 'cancelled', 422, 'รายการเช็คชื่อนี้ถูกงดเช็คแล้ว');

        $term = $session->academicTerm ?: AcademicTerm::query()->find($session->academic_term_id);
        abort_unless($term, 404, 'ไม่พบภาคเรียนของรายการเช็คชื่อ');

        $this->abortUnlessMorningAssemblyWriteAvailable(
            $term,
            optional($session->session_date)->toDateString(),
            $calendarService
        );

        $studentIds = Student::query()
            ->where('student_group_id', $session->student_group_id)
            ->where('is_active', true)
            ->where('status', 'studying')
            ->pluck('id')
            ->values();

        $date = optional($session->session_date)->toDateString();

        $exemptedStudentIds = MorningAssemblyStudentExemption::query()
            ->where('academic_term_id', $session->academic_term_id)
            ->where('student_group_id', $session->student_group_id)
            ->activeForDate($date)
            ->pluck('student_id')
            ->values();

        $requiredStudentIds = $studentIds
            ->diff($exemptedStudentIds)
            ->values();

        $checkedStudentIds = MorningAssemblyRecord::query()
            ->where('morning_assembly_session_id', $session->id)
            ->whereIn('student_id', $requiredStudentIds)
            ->whereNotNull('status')
            ->where('status', '!=', 'exempted')
            ->pluck('student_id')
            ->values();

        $missingStudentIds = $requiredStudentIds
            ->diff($checkedStudentIds)
            ->values();

        abort_if(
            $missingStudentIds->isNotEmpty(),
            422,
            'กรุณาเช็คชื่อนักเรียนให้ครบก่อนส่งผล'
        );

        foreach ($exemptedStudentIds as $studentId) {
            MorningAssemblyRecord::query()->updateOrCreate(
                [
                    'morning_assembly_session_id' => $session->id,
                    'student_id' => $studentId,
                ],
                [
                    'status' => 'exempted',
                    'checked_at' => now(),
                    'remark' => 'ได้รับการยกเว้นไม่ต้องเข้าแถวหน้าเสาธง',
                ]
            );
        }

        $preserveLockedStatus = $this->temporaryFullBackdateEnabled()
            && $session->status === 'locked';

        $session->update([
            // เก็บ locked ไว้ในฐานข้อมูล เพื่อให้กลับสู่กฎเดิมเมื่อปิดโหมดชั่วคราว
            'status' => $preserveLockedStatus ? 'locked' : 'submitted',
            'submitted_at' => $session->submitted_at ?? now(),
            'updated_by' => $user->id,
        ]);

        return response()->json([
            'message' => 'ส่งผลเช็คชื่อหน้าเสาธงเรียบร้อย',
            'session' => $this->sessionResource($session->fresh()),
        ]);
    }
    public function updateRecords(
        Request $request,
        MorningAssemblySession $session,
        AcademicCalendarService $calendarService
    ) {
        $user = $request->user();

        abort_unless(
            $user->isTeacher() && $user->teacher,
            403,
            'บัญชีนี้ไม่ใช่บัญชีครู หรือยังไม่ได้ผูกข้อมูลครู'
        );

        $this->authorizeAdvisorGroup($user->teacher, (int) $session->student_group_id);

        abort_if(
            $session->status === 'locked'
                && ! $this->temporaryFullBackdateEnabled(),
            423,
            'รายการเช็คชื่อนี้ถูกล็อกแล้ว'
        );
        abort_if($session->status === 'cancelled', 422, 'รายการเช็คชื่อนี้ถูกงดเช็คแล้ว');

        $term = $session->academicTerm ?: AcademicTerm::query()->find($session->academic_term_id);
        abort_unless($term, 404, 'ไม่พบภาคเรียนของรายการเช็คชื่อ');

        $this->abortUnlessMorningAssemblyWriteAvailable(
            $term,
            optional($session->session_date)->toDateString(),
            $calendarService
        );

        $validated = $request->validate([
            'records' => ['required', 'array'],
            'records.*.student_id' => ['required', 'integer', 'exists:students,id'],
            'records.*.status' => [
                'nullable',
                'string',
                'in:present,late,personal_leave,sick_leave,absent,exempted',
            ],
            'records.*.remark' => ['nullable', 'string'],
        ]);

        $studentIdsInGroup = Student::query()
            ->where('student_group_id', $session->student_group_id)
            ->where('is_active', true)
            ->where('status', 'studying')
            ->pluck('id')
            ->values();

        $submittedStudentIds = collect($validated['records'])
            ->pluck('student_id')
            ->values();

        $invalidStudentIds = $submittedStudentIds
            ->diff($studentIdsInGroup)
            ->values();

        abort_if(
            $invalidStudentIds->isNotEmpty(),
            422,
            'มีนักเรียนที่ไม่ได้อยู่ในกลุ่มนี้'
        );

        $date = optional($session->session_date)->toDateString();

        $exemptedStudentIds = MorningAssemblyStudentExemption::query()
            ->where('academic_term_id', $session->academic_term_id)
            ->where('student_group_id', $session->student_group_id)
            ->activeForDate($date)
            ->pluck('student_id')
            ->values();

        foreach ($validated['records'] as $recordData) {
            $studentId = (int) $recordData['student_id'];
            $isExempted = $exemptedStudentIds->contains($studentId);

            $status = $isExempted
                ? 'exempted'
                : ($recordData['status'] ?? null);

            MorningAssemblyRecord::query()->updateOrCreate(
                [
                    'morning_assembly_session_id' => $session->id,
                    'student_id' => $studentId,
                ],
                [
                    'status' => $status,
                    'checked_at' => $status ? now() : null,
                    'remark' => $recordData['remark'] ?? null,
                ]
            );
        }

        $session->update([
            // ถ้าเดิม locked ให้คง locked ไว้ในฐานข้อมูล แล้วปลดเฉพาะตอนตอบ API
            'status' => in_array($session->status, ['submitted', 'locked'], true)
                ? $session->status
                : 'draft',
            'updated_by' => $user->id,
        ]);

        $freshSession = $session->fresh();

        return response()->json([
            'message' => 'บันทึกผลเช็คชื่อหน้าเสาธงเรียบร้อย',
            'session' => $this->sessionResource($freshSession),
        ]);
    }

    public function storeExemption(Request $request)
    {
        $user = $request->user();

        abort_unless(
            $user->isTeacher() && $user->teacher,
            403,
            'บัญชีนี้ไม่ใช่บัญชีครู หรือยังไม่ได้ผูกข้อมูลครู'
        );

        $validated = $request->validate([
            'student_group_id' => ['required', 'integer', 'exists:student_groups,id'],
            'student_id' => ['required', 'integer', 'exists:students,id'],
            'exempt_type' => [
                'required',
                'string',
                Rule::in([
                    'late_card',
                    'medical',
                    'internship',
                    'special_permission',
                    'other',
                ]),
            ],
            'reason' => ['nullable', 'string'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ]);

        $term = AcademicTerm::query()
            ->where('is_current', true)
            ->where('is_active', true)
            ->first();

        abort_unless($term, 404, 'ไม่พบภาคเรียนปัจจุบัน');

        $group = StudentGroup::query()->findOrFail($validated['student_group_id']);

        $this->authorizeAdvisorGroup($user->teacher, (int) $group->id);

        $student = Student::query()
            ->where('id', $validated['student_id'])
            ->where('student_group_id', $group->id)
            ->where('is_active', true)
            ->where('status', 'studying')
            ->first();

        abort_unless($student, 422, 'ไม่พบนักเรียนในกลุ่มเรียนนี้');

        $startDate = $validated['start_date'] ?? null;
        $endDate = $validated['end_date'] ?? null;

        $hasOverlappingExemption = MorningAssemblyStudentExemption::query()
            ->where('academic_term_id', $term->id)
            ->where('student_group_id', $group->id)
            ->where('student_id', $student->id)
            ->where('is_active', true)
            ->where(function ($query) use ($startDate, $endDate) {
                $query
                    ->where(function ($q) use ($startDate, $endDate) {
                        $q->whereNull('start_date')
                            ->whereNull('end_date');
                    })
                    ->orWhere(function ($q) use ($startDate, $endDate) {
                        if ($startDate) {
                            $q->whereNull('end_date')
                                ->orWhereDate('end_date', '>=', $startDate);
                        }

                        if ($endDate) {
                            $q->whereNull('start_date')
                                ->orWhereDate('start_date', '<=', $endDate);
                        }
                    });
            })
            ->exists();

        abort_if(
            $hasOverlappingExemption,
            422,
            'นักเรียนคนนี้มีข้อมูลยกเว้นในช่วงวันที่ซ้ำกันอยู่แล้ว'
        );

        $exemption = MorningAssemblyStudentExemption::query()->create([
            'academic_term_id' => $term->id,
            'student_group_id' => $group->id,
            'student_id' => $student->id,
            'exempt_type' => $validated['exempt_type'],
            'reason' => $validated['reason'] ?? null,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'is_active' => true,
            'created_by' => $user->id,
        ]);

        $this->syncExemptionToExistingSessions($exemption, $user->id);

        return response()->json([
            'message' => 'บันทึกข้อมูลยกเว้นการเข้าแถวเรียบร้อย',
            'exemption' => $this->exemptionResource($exemption->fresh()),
        ]);
    }

    public function updateExemption(Request $request, MorningAssemblyStudentExemption $exemption)
    {
        $user = $request->user();

        abort_unless(
            $user->isTeacher() && $user->teacher,
            403,
            'บัญชีนี้ไม่ใช่บัญชีครู หรือยังไม่ได้ผูกข้อมูลครู'
        );

        $this->authorizeAdvisorGroup($user->teacher, (int) $exemption->student_group_id);

        $validated = $request->validate([
            'exempt_type' => [
                'required',
                'string',
                Rule::in([
                    'late_card',
                    'medical',
                    'internship',
                    'special_permission',
                    'other',
                ]),
            ],
            'reason' => ['nullable', 'string'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $startDate = $validated['start_date'] ?? null;
        $endDate = $validated['end_date'] ?? null;

        $hasOverlappingExemption = MorningAssemblyStudentExemption::query()
            ->where('id', '!=', $exemption->id)
            ->where('academic_term_id', $exemption->academic_term_id)
            ->where('student_group_id', $exemption->student_group_id)
            ->where('student_id', $exemption->student_id)
            ->where('is_active', true)
            ->where(function ($query) use ($startDate, $endDate) {
                $query
                    ->where(function ($q) {
                        $q->whereNull('start_date')
                            ->whereNull('end_date');
                    })
                    ->orWhere(function ($q) use ($startDate, $endDate) {
                        if ($startDate) {
                            $q->whereNull('end_date')
                                ->orWhereDate('end_date', '>=', $startDate);
                        }

                        if ($endDate) {
                            $q->whereNull('start_date')
                                ->orWhereDate('start_date', '<=', $endDate);
                        }
                    });
            })
            ->exists();

        abort_if(
            $hasOverlappingExemption,
            422,
            'นักเรียนคนนี้มีข้อมูลยกเว้นในช่วงวันที่ซ้ำกันอยู่แล้ว'
        );

        $exemption->update([
            'exempt_type' => $validated['exempt_type'],
            'reason' => $validated['reason'] ?? null,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        $this->syncExemptionToExistingSessions($exemption->fresh(), $user->id);

        return response()->json([
            'message' => 'แก้ไขข้อมูลยกเว้นการเข้าแถวเรียบร้อย',
            'exemption' => $this->exemptionResource($exemption->fresh()),
        ]);
    }

    public function destroyExemption(MorningAssemblyStudentExemption $exemption)
    {
        $user = request()->user();

        abort_unless(
            $user->isTeacher() && $user->teacher,
            403,
            'บัญชีนี้ไม่ใช่บัญชีครู หรือยังไม่ได้ผูกข้อมูลครู'
        );

        $this->authorizeAdvisorGroup($user->teacher, (int) $exemption->student_group_id);

        $exemption->update([
            'is_active' => false,
        ]);

        return response()->json([
            'message' => 'ยกเลิกข้อมูลยกเว้นการเข้าแถวเรียบร้อย',
        ]);
    }

    private function syncExemptionToExistingSessions(
        MorningAssemblyStudentExemption $exemption,
        int $userId
    ): void {
        if (! $exemption->is_active) {
            return;
        }

        $sessions = MorningAssemblySession::query()
            ->where('academic_term_id', $exemption->academic_term_id)
            ->where('student_group_id', $exemption->student_group_id)
            ->when(
                ! $this->temporaryFullBackdateEnabled(),
                fn ($query) => $query->where('status', '!=', 'locked')
            )
            ->when($exemption->start_date, function ($query) use ($exemption) {
                $query->whereDate('session_date', '>=', $exemption->start_date);
            })
            ->when($exemption->end_date, function ($query) use ($exemption) {
                $query->whereDate('session_date', '<=', $exemption->end_date);
            })
            ->get();

        foreach ($sessions as $session) {
            MorningAssemblyRecord::query()->updateOrCreate(
                [
                    'morning_assembly_session_id' => $session->id,
                    'student_id' => $exemption->student_id,
                ],
                [
                    'status' => 'exempted',
                    'checked_at' => now(),
                    'remark' => $exemption->reason ?: 'ได้รับการยกเว้นไม่ต้องเข้าแถวหน้าเสาธง',
                ]
            );

            $session->update([
                'updated_by' => $userId,
            ]);
        }
    }

    private function exemptionResource(MorningAssemblyStudentExemption $exemption): array
    {
        return [
            'id' => $exemption->id,
            'academic_term_id' => $exemption->academic_term_id,
            'student_group_id' => $exemption->student_group_id,
            'student_id' => $exemption->student_id,
            'exempt_type' => $exemption->exempt_type,
            'exempt_type_label' => $exemption->exempt_type_label,
            'reason' => $exemption->reason,
            'start_date' => optional($exemption->start_date)->toDateString(),
            'end_date' => optional($exemption->end_date)->toDateString(),
            'is_active' => (bool) $exemption->is_active,
        ];
    }

    public function updateGroupSetting(Request $request, StudentGroup $group)
    {
        $user = $request->user();

        abort_unless(
            $user->isTeacher() && $user->teacher,
            403,
            'บัญชีนี้ไม่ใช่บัญชีครู หรือยังไม่ได้ผูกข้อมูลครู'
        );

        $this->authorizeAdvisorGroup($user->teacher, (int) $group->id);

        $validated = $request->validate([
            'is_required' => ['required', 'boolean'],
            'exempt_type' => [
                'nullable',
                'string',
                Rule::in([
                    'professional_training',
                    'long_activity',
                    'other',
                ]),
            ],
            'note' => ['nullable', 'string'],
        ]);

        $term = AcademicTerm::query()
            ->where('is_current', true)
            ->where('is_active', true)
            ->first();

        abort_unless($term, 404, 'ไม่พบภาคเรียนปัจจุบัน');

        if (! $validated['is_required'] && empty($validated['exempt_type'])) {
            abort(422, 'กรุณาเลือกประเภทการยกเว้นทั้งกลุ่ม');
        }

        $setting = MorningAssemblyGroupSetting::query()->updateOrCreate(
            [
                'academic_term_id' => $term->id,
                'student_group_id' => $group->id,
            ],
            [
                'is_required' => (bool) $validated['is_required'],
                'exempt_type' => $validated['is_required']
                    ? null
                    : ($validated['exempt_type'] ?? null),
                'note' => $validated['is_required']
                    ? null
                    : ($validated['note'] ?? null),
                'managed_by' => $user->id,
            ]
        );

        return response()->json([
            'message' => 'บันทึกตั้งค่ากลุ่มเข้าแถวเรียบร้อย',
            'setting' => [
                'id' => $setting->id,
                'is_required' => (bool) $setting->is_required,
                'exempt_type' => $setting->exempt_type,
                'exempt_type_label' => $setting->exempt_type_label,
                'note' => $setting->note,
                'managed_by' => $setting->managed_by,
            ],
        ]);
    }

    public function report(
        Request $request,
        MorningAssemblyReportService $reportService
    ) {
        $user = $request->user();

        abort_unless(
            $user->isTeacher() && $user->teacher,
            403,
            'บัญชีนี้ไม่ใช่บัญชีครู หรือยังไม่ได้ผูกข้อมูลครู'
        );

        $validated = $request->validate([
            'student_group_id' => [
                'required',
                'integer',
                'exists:student_groups,id',
            ],
            'week_no' => [
                'nullable',
                'integer',
                'min:1',
            ],
        ]);

        return response()->json(
            $reportService->summary(
                $user,
                (int) $validated['student_group_id'],
                isset($validated['week_no'])
                    ? (int) $validated['week_no']
                    : null
            )
        );
    }

    // public function report(Request $request, AttendanceCalculationService $attendanceCalculationService)
    // {
    //     $user = $request->user();

    //     abort_unless(
    //         $user->isTeacher() && $user->teacher,
    //         403,
    //         'บัญชีนี้ไม่ใช่บัญชีครู หรือยังไม่ได้ผูกข้อมูลครู'
    //     );

    //     $validated = $request->validate([
    //         'student_group_id' => ['required', 'integer', 'exists:student_groups,id'],
    //         'week_no' => ['nullable', 'integer', 'min:1'],
    //     ]);

    //     $term = AcademicTerm::query()
    //         ->where('is_current', true)
    //         ->where('is_active', true)
    //         ->first();

    //     abort_unless($term, 404, 'ไม่พบภาคเรียนปัจจุบัน');

    //     $group = StudentGroup::query()
    //         ->with('educationLevel')
    //         ->findOrFail($validated['student_group_id']);

    //     $this->authorizeAdvisorGroup($user->teacher, (int) $group->id);

    //     $startDate = Carbon::parse($term->start_date)->startOfDay();
    //     $endDate = Carbon::parse($term->end_date)->startOfDay();
    //     $today = now()->startOfDay();

    //     /*
    //     * จำนวนสัปดาห์เช็คชื่อหน้าเสาธงตามระดับการศึกษา
    //     * ปวช. = 17 สัปดาห์
    //     * ปวส. = 15 สัปดาห์
    //     */
    //     $maxWeekNo = $attendanceCalculationService->reportWeeksForGroup($group);

    //     /*
    //  * วันสุดท้ายที่ใช้ในรายงานหน้าเสาธง
    //  * ไม่ใช้ end_date ของ term ตรง ๆ เพราะ term อาจรวมช่วงสอบ/สัปดาห์ที่ไม่เช็คหน้าเสาธง
    //  */
    //     $assemblyEndDate = $startDate->copy()
    //         ->addWeeks($maxWeekNo)
    //         ->subDay()
    //         ->startOfDay();

    //     if ($assemblyEndDate->gt($endDate)) {
    //         $assemblyEndDate = $endDate->copy();
    //     }

    //     $summaryEndDate = $today->gt($assemblyEndDate)
    //         ? $assemblyEndDate
    //         : $today;

    //     if ($summaryEndDate->lt($startDate)) {
    //         $summaryEndDate = $startDate->copy();
    //     }

    //     $currentWeekNo = $today->lt($startDate)
    //         ? 1
    //         : (int) floor($startDate->diffInDays($today) / 7) + 1;

    //     $currentWeekNo = max(1, min($currentWeekNo, $maxWeekNo));

    //     $weekNo = (int) ($validated['week_no'] ?? $currentWeekNo);
    //     $weekNo = max(1, min($weekNo, $maxWeekNo));

    //     $weekStart = $startDate->copy()->addWeeks($weekNo - 1);

    //     $dates = collect(range(0, 4))->map(function ($offset) use ($weekStart, $assemblyEndDate) {
    //         $date = $weekStart->copy()->addDays($offset);

    //         return [
    //             'date' => $date->toDateString(),
    //             'label' => ThaiDate::shortDayDate($date),
    //             'mobile_label' => ThaiDate::dayShort($date),
    //             'is_in_term' => $date->lte($assemblyEndDate),
    //         ];
    //     })->values();

    //     $dateStrings = $dates->pluck('date')->values();

    //     $students = Student::query()
    //         ->where('student_group_id', $group->id)
    //         ->where('is_active', true)
    //         ->where('status', 'studying')
    //         ->orderBy('student_code')
    //         ->get();

    //     $weekSessions = MorningAssemblySession::query()
    //         ->where('academic_term_id', $term->id)
    //         ->where('student_group_id', $group->id)
    //         ->whereIn('session_date', $dateStrings)
    //         ->with('records')
    //         ->get();

    //     $weekRecords = collect();

    //     foreach ($weekSessions as $session) {
    //         foreach ($session->records as $record) {
    //             $weekRecords->put(
    //                 $record->student_id . '|' . optional($session->session_date)->toDateString(),
    //                 $record
    //             );
    //         }
    //     }

    //     $weekExemptions = MorningAssemblyStudentExemption::query()
    //         ->where('academic_term_id', $term->id)
    //         ->where('student_group_id', $group->id)
    //         ->where('is_active', true)
    //         ->where(function ($query) use ($dateStrings) {
    //             $firstDate = $dateStrings->first();
    //             $lastDate = $dateStrings->last();

    //             $query->where(function ($q) use ($lastDate) {
    //                 $q->whereNull('start_date')
    //                     ->orWhereDate('start_date', '<=', $lastDate);
    //             })->where(function ($q) use ($firstDate) {
    //                 $q->whereNull('end_date')
    //                     ->orWhereDate('end_date', '>=', $firstDate);
    //             });
    //         })
    //         ->get()
    //         ->groupBy('student_id');

    //     $summarySessions = MorningAssemblySession::query()
    //         ->where('academic_term_id', $term->id)
    //         ->where('student_group_id', $group->id)
    //         ->whereDate('session_date', '>=', $startDate)
    //         ->whereDate('session_date', '<=', $summaryEndDate)
    //         ->where('status', '!=', 'cancelled')
    //         ->with('records')
    //         ->get();

    //     $summaryCounts = [];

    //     foreach ($summarySessions as $session) {
    //         foreach ($session->records as $record) {
    //             if (! $record->status) {
    //                 continue;
    //             }

    //             $studentId = $record->student_id;
    //             $summaryCounts[$studentId] ??= $this->emptyReportSummary();

    //             if (array_key_exists($record->status, $summaryCounts[$studentId])) {
    //                 $summaryCounts[$studentId][$record->status]++;
    //             }
    //         }
    //     }

    //     $students = $students->map(function (Student $student) use ($dates, $weekRecords, $weekExemptions, $summaryCounts) {
    //         $recordsByDate = [];

    //         foreach ($dates as $day) {
    //             $date = $day['date'];
    //             $key = $student->id . '|' . $date;
    //             $record = $weekRecords->get($key);

    //             if ($record) {
    //                 $recordsByDate[$date] = $this->reportStatusResource($record->status, $record->remark);
    //                 continue;
    //             }

    //             $activeExemption = $this->findActiveReportExemption(
    //                 $weekExemptions->get($student->id, collect()),
    //                 $date
    //             );

    //             if ($activeExemption) {
    //                 $recordsByDate[$date] = $this->reportStatusResource(
    //                     'exempted',
    //                     $activeExemption->reason
    //                 );
    //                 continue;
    //             }

    //             $recordsByDate[$date] = $this->reportStatusResource(null, null);
    //         }

    //         $summary = $summaryCounts[$student->id] ?? $this->emptyReportSummary();
    //         $summary['attendance_percent'] = $this->calculateAttendancePercent($summary);

    //         return [
    //             'id' => $student->id,
    //             'student_code' => $student->student_code,
    //             'full_name' => $student->full_name,
    //             'records' => $recordsByDate,
    //             'summary' => $summary,
    //         ];
    //     })->values();

    //     $weekOptions = collect(range(1, $maxWeekNo))
    //         ->map(function ($weekNo) {
    //             return [
    //                 'value' => $weekNo,
    //                 'label' => "สัปดาห์ที่ {$weekNo}",
    //             ];
    //         })
    //         ->values();

    //     return response()->json([
    //         'term' => [
    //             'id' => $term->id,
    //             'academic_year_id' => $term->academic_year_id,
    //             'term' => $term->term ?? $term->term_no ?? null,
    //             'term_no' => $term->term_no ?? $term->term ?? null,
    //             'start_date' => optional($term->start_date)->toDateString(),
    //             'end_date' => optional($term->end_date)->toDateString(),
    //             'label' => $this->termLabel($term),
    //         ],
    //         'group' => [
    //             'id' => $group->id,
    //             'group_code' => $group->group_code,
    //             'name_th' => $group->name_th,
    //             'short_name_th' => $group->short_name_th,
    //             'education_level_id' => $group->education_level_id,
    //             'education_level' => $group->educationLevel ? [
    //                 'id' => $group->educationLevel->id,
    //                 'name_th' => $group->educationLevel->name_th,
    //                 'short_name_th' => $group->educationLevel->short_name_th,
    //                 'name_en' => $group->educationLevel->name_en,
    //                 'short_name_en' => $group->educationLevel->short_name_en,
    //             ] : null,
    //         ],
    //         'week_no' => $weekNo,
    //         'max_week_no' => $maxWeekNo,
    //         'week_options' => $weekOptions,
    //         'dates' => $dates,
    //         'summary_until_date' => $summaryEndDate->toDateString(),
    //         'students' => $students,
    //     ]);
    // }

    // private function emptyReportSummary(): array
    // {
    //     return [
    //         'present' => 0,
    //         'late' => 0,
    //         'personal_leave' => 0,
    //         'sick_leave' => 0,
    //         'absent' => 0,
    //         'exempted' => 0,
    //     ];
    // }

    // private function calculateAttendancePercent(array $summary): float
    // {
    //     $countable =
    //         (int) ($summary['present'] ?? 0) +
    //         (int) ($summary['late'] ?? 0) +
    //         (int) ($summary['personal_leave'] ?? 0) +
    //         (int) ($summary['sick_leave'] ?? 0) +
    //         (int) ($summary['absent'] ?? 0);

    //     if ($countable <= 0) {
    //         return 0;
    //     }

    //     $attended = (int) ($summary['present'] ?? 0) + (int) ($summary['late'] ?? 0);

    //     return round(($attended / $countable) * 100, 1);
    // }

    // private function reportStatusResource(?string $status, ?string $remark = null): array
    // {
    //     $meta = match ($status) {
    //         'present' => ['label' => 'มา', 'symbol' => '✓'],
    //         'late' => ['label' => 'สาย', 'symbol' => 'ส'],
    //         'personal_leave' => ['label' => 'ลากิจ', 'symbol' => 'ก'],
    //         'sick_leave' => ['label' => 'ลาป่วย', 'symbol' => 'ป'],
    //         'absent' => ['label' => 'ขาด', 'symbol' => '×'],
    //         'exempted' => ['label' => 'ยกเว้น', 'symbol' => 'ย'],
    //         default => ['label' => 'ไม่มีข้อมูล', 'symbol' => '-'],
    //     };

    //     return [
    //         'status' => $status,
    //         'status_label' => $meta['label'],
    //         'symbol' => $meta['symbol'],
    //         'remark' => $remark,
    //     ];
    // }

    // private function findActiveReportExemption($exemptions, string $date): ?MorningAssemblyStudentExemption
    // {
    //     $date = Carbon::parse($date)->startOfDay();

    //     foreach ($exemptions as $exemption) {
    //         $start = $exemption->start_date
    //             ? Carbon::parse($exemption->start_date)->startOfDay()
    //             : null;

    //         $end = $exemption->end_date
    //             ? Carbon::parse($exemption->end_date)->startOfDay()
    //             : null;

    //         if ($start && $date->lt($start)) {
    //             continue;
    //         }

    //         if ($end && $date->gt($end)) {
    //             continue;
    //         }

    //         return $exemption;
    //     }

    //     return null;
    // }
}
