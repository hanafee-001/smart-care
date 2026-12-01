<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\AttendanceRecord;
use App\Models\Student;
use App\Models\Subject;
use App\Services\Attendance\AttendanceCalculationService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdvisorAttendanceController extends Controller
{
    public function __construct(
        private AttendanceCalculationService $attendanceCalculationService
    ) {}
    public function riskStudents(Request $request)
    {
        $user = $request->user();

        $term = $this->currentTerm();

        if (!$term) {
            return response()->json([
                'term' => null,
                'items' => [],
            ]);
        }

        $limit = (int) $request->input('limit', 10);
        $limit = max(1, min($limit, 50));

        $advisorGroupIds = $this->advisorGroupIds($user);

        if ($advisorGroupIds->isEmpty()) {
            return response()->json([
                'term' => $this->termPayload($term),
                'items' => [],
            ]);
        }

        $rows = $this->absenceSummaryQuery($term->id)
            ->join('students', 'students.id', '=', 'attendance_records.student_id')
            ->whereIn('students.student_group_id', $advisorGroupIds)
            ->havingRaw('absence_score >= ?', [3])
            ->orderByDesc('absence_score')
            ->orderByDesc('absent_count')
            ->limit($limit)
            ->get();

        $students = Student::query()
            ->with('studentGroup')
            ->whereIn('id', $rows->pluck('student_id')->unique()->values())
            ->get()
            ->keyBy('id');

        $subjects = Subject::query()
            ->whereIn('id', $rows->pluck('subject_id')->unique()->values())
            ->get()
            ->keyBy('id');

        return response()->json([
            'term' => $this->termPayload($term),
            'items' => $rows->map(function ($row) use ($students, $subjects) {
                $student = $students->get($row->student_id);
                $subject = $subjects->get($row->subject_id);

                return $this->riskStudentPayload($row, $student, $subject);
            })->values(),
        ]);
    }

    public function show(Request $request)
    {
        $validated = $request->validate([
            'student_id' => ['nullable', 'integer', 'exists:students,id'],
            'subject_id' => ['nullable', 'integer', 'exists:subjects,id'],
        ]);

        $user = $request->user();
        $term = $this->currentTerm();

        if (!$term) {
            return response()->json([
                'term' => null,
                'student' => null,
                'subjects' => [],
                'selected_subject_id' => null,
                'summary' => null,
                'records' => [],
                'risk_students' => [],
            ]);
        }

        $advisorGroupIds = $this->advisorGroupIds($user);

        if ($advisorGroupIds->isEmpty()) {
            return response()->json([
                'term' => $this->termPayload($term),
                'student' => null,
                'subjects' => [],
                'selected_subject_id' => null,
                'summary' => null,
                'records' => [],
                'risk_students' => [],
            ]);
        }

        $studentId = $validated['student_id'] ?? null;

        if (!$studentId) {
            $riskStudents = $this->riskStudents($request)->getData(true);

            return response()->json([
                'term' => $this->termPayload($term),
                'student' => null,
                'subjects' => [],
                'selected_subject_id' => null,
                'summary' => null,
                'records' => [],
                'risk_students' => $riskStudents['items'] ?? [],
            ]);
        }

        $student = Student::query()
            ->with(['studentGroup', 'guardians'])
            ->whereIn('student_group_id', $advisorGroupIds)
            ->findOrFail($studentId);

        $subjectRows = $this->absenceSummaryQuery($term->id)
            ->where('attendance_records.student_id', $student->id)
            ->orderByDesc('absence_score')
            ->orderByDesc('absent_count')
            ->get();

        $subjectIds = $subjectRows->pluck('subject_id')->unique()->values();

        $subjects = Subject::query()
            ->whereIn('id', $subjectIds)
            ->get()
            ->keyBy('id');

        $subjectSummaries = $subjectRows
            ->map(function ($row) use ($subjects) {
                $subject = $subjects->get($row->subject_id);

                return [
                    'subject_id' => (int) $row->subject_id,
                    'subject_code' => $subject?->subject_code,
                    'subject_name' => $subject?->name_th,
                    'absence_score' => round((float) $row->absence_score, 2),
                    'absence_score_label' => $this->formatScore((float) $row->absence_score),
                    'absent_count' => (int) $row->absent_count,
                    'personal_leave_count' => (int) $row->personal_leave_count,
                    'sick_leave_count' => (int) $row->sick_leave_count,
                    'late_count' => (int) $row->late_count,
                ];
            })
            ->values();

        $selectedSubjectId = $validated['subject_id'] ?? null;

        if (!$selectedSubjectId && $subjectSummaries->isNotEmpty()) {
            $selectedSubjectId = (int) $subjectSummaries->first()['subject_id'];
        }

        if ($selectedSubjectId && !$subjectSummaries->contains('subject_id', (int) $selectedSubjectId)) {
            abort(404, 'ไม่พบข้อมูลรายวิชานี้ของนักเรียนในกลุ่มที่ปรึกษา');
        }

        $summary = $selectedSubjectId
            ? $subjectSummaries->firstWhere('subject_id', (int) $selectedSubjectId)
            : null;

        $records = $selectedSubjectId
            ? $this->attendanceRecords($term->id, $student->id, (int) $selectedSubjectId)
            : collect();

        return response()->json([
            'term' => $this->termPayload($term),
            'student' => $this->studentPayload($student),
            'subjects' => $subjectSummaries,
            'selected_subject_id' => $selectedSubjectId ? (int) $selectedSubjectId : null,
            'summary' => $summary,
            'records' => $records->values(),
            'risk_students' => [],
        ]);
    }

    private function currentTerm(): ?AcademicTerm
    {
        return AcademicTerm::query()
            ->with('academicYear')
            ->where('is_current', true)
            ->where('is_active', true)
            ->first();
    }

    private function advisorGroupIds($user)
    {
        /*
        |--------------------------------------------------------------------------
        | Advisor Attendance Scope
        |--------------------------------------------------------------------------
        |
        | หน้า /teacher/advisor-attendance เป็นบริบทของ "ครูที่ปรึกษา"
        | ถ้า user มีหลาย role เช่น admin + teacher ให้ยึดกลุ่มที่เป็นที่ปรึกษาก่อน
        | เพื่อไม่ให้ admin ที่เป็นครูเห็นข้อมูลนักเรียนทุกกลุ่มในหน้า SPA นี้
        |
        */

        if ($user->isTeacher() && $user->teacher) {
            return $user->teacher
                ->advisingGroups()
                ->pluck('student_groups.id');
        }

        if ($this->canViewAllAdvisorAttendance($user)) {
            return DB::table('student_groups')->pluck('id');
        }

        return collect();
    }

    private function canViewAllAdvisorAttendance($user): bool
    {
        if (method_exists($user, 'isProgrammer') && $user->isProgrammer()) {
            return true;
        }

        if (method_exists($user, 'isAdmin') && $user->isAdmin()) {
            return true;
        }

        return false;
    }

    private function absenceSummaryQuery(int $academicTermId)
    {
        return AttendanceRecord::query()
            ->join('attendance_sessions', 'attendance_sessions.id', '=', 'attendance_records.attendance_session_id')
            ->select([
                'attendance_records.student_id',
                'attendance_sessions.subject_id',
                DB::raw(
                    $this->attendanceCalculationService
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
            ->where(function ($query) {
                $query->whereNotNull('attendance_sessions.submitted_at')
                    ->orWhereIn('attendance_sessions.status', ['submitted', 'locked']);
            })
            ->whereIn(
                'attendance_records.attendance_status',
                $this->attendanceCalculationService->absenceStatuses()
            )
            ->groupBy([
                'attendance_records.student_id',
                'attendance_sessions.subject_id',
            ]);
    }

    private function attendanceRecords(int $academicTermId, int $studentId, int $subjectId)
    {
        return AttendanceRecord::query()
            ->with([
                'session.subject',
                'session.classSchedule',
                'session.teacher',
            ])
            ->join('attendance_sessions', 'attendance_sessions.id', '=', 'attendance_records.attendance_session_id')
            ->where('attendance_records.student_id', $studentId)
            ->where('attendance_sessions.academic_term_id', $academicTermId)
            ->where('attendance_sessions.subject_id', $subjectId)
            ->where(function ($query) {
                $query->whereNotNull('attendance_sessions.submitted_at')
                    ->orWhereIn('attendance_sessions.status', ['submitted', 'locked']);
            })
            ->orderByDesc('attendance_sessions.session_date')
            ->orderByDesc('attendance_sessions.period_start')
            ->select('attendance_records.*')
            ->get()
            ->map(function (AttendanceRecord $record) {
                $session = $record->session;

                return [
                    'id' => $record->id,
                    'session_id' => $record->attendance_session_id,
                    'session_date' => optional($session?->session_date)->toDateString()
                        ?? $session?->session_date,
                    'session_date_th' => $this->dateTh($session?->session_date),
                    'period_label' => $session
                        ? "คาบ {$session->period_start}-{$session->period_end}"
                        : '-',
                    'attendance_status' => $record->attendance_status,
                    'status_label' => $record->status_label,
                    'status_weight' => $this->attendanceCalculationService->weight($record->attendance_status),
                    'teacher_name' => $session?->teacher?->full_name,
                    'remark' => $record->remark,
                ];
            });
    }

    private function riskStudentPayload($row, ?Student $student, ?Subject $subject): array
    {
        return [
            'id' => $student?->id ?? (int) $row->student_id,
            'student_id' => $student?->id ?? (int) $row->student_id,
            'student_code' => $student?->student_code,
            'full_name' => $student?->full_name,
            'group_name' => $student?->studentGroup?->short_name_th,
            'group_code' => $student?->studentGroup?->group_code,
            'subject_id' => $subject?->id ?? (int) $row->subject_id,
            'subject_code' => $subject?->subject_code,
            'subject_name' => $subject?->name_th,
            'absence_score' => round((float) $row->absence_score, 2),
            'absence_score_label' => $this->formatScore((float) $row->absence_score),
            'absent_count' => (int) $row->absent_count,
            'personal_leave_count' => (int) $row->personal_leave_count,
            'sick_leave_count' => (int) $row->sick_leave_count,
            'late_count' => (int) $row->late_count,
        ];
    }

    private function studentPayload(Student $student): array
    {
        return [
            'id' => $student->id,
            'student_code' => $student->student_code,
            'full_name' => $student->full_name,
            'photo_url' => $student->photo_url,
            'group_name' => $student->studentGroup?->short_name_th,
            'group_code' => $student->studentGroup?->group_code,
            'guardians' => $student->guardians
                ->map(function ($guardian) {
                    return [
                        'id' => $guardian->id,
                        'full_name' => $guardian->full_name,
                        'phone' => $guardian->phone,
                        'relationship' => $guardian->pivot?->relationship,
                        'can_receive_notification' => (bool) $guardian->pivot?->can_receive_notification,
                    ];
                })
                ->values(),
        ];
    }

    private function termPayload(AcademicTerm $term): array
    {
        return [
            'id' => $term->id,
            'term' => $term->term,
            'display_name' => $term->display_name,
        ];
    }

    private function dateTh($date): ?string
    {
        if (!$date) {
            return null;
        }

        return Carbon::parse($date)->format('d/m/Y');
    }

    private function formatScore(float $score): string
    {
        return rtrim(rtrim(number_format($score, 2), '0'), '.');
    }
}
