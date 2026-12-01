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

class GuardianAttendanceController extends Controller
{
    public function __construct(
        private AttendanceCalculationService $attendanceCalculationService
    ) {}

    public function show(Request $request)
    {
        $validated = $request->validate([
            'student_id' => ['nullable', 'integer', 'exists:students,id'],
            'subject_id' => ['nullable', 'integer', 'exists:subjects,id'],
        ]);

        $user = $request->user();
        $guardian = $user->guardian;
        $term = $this->currentTerm();

        if (!$guardian || !$guardian->is_active) {
            return response()->json([
                'term' => $term ? $this->termPayload($term) : null,
                'guardian' => null,
                'children' => [],
                'student' => null,
                'subjects' => [],
                'selected_subject_id' => null,
                'summary' => null,
                'records' => [],
                'message' => 'ไม่พบข้อมูลผู้ปกครองของบัญชีนี้',
            ], 403);
        }

        if (!$term) {
            return response()->json([
                'term' => null,
                'guardian' => $this->guardianPayload($guardian),
                'children' => [],
                'student' => null,
                'subjects' => [],
                'selected_subject_id' => null,
                'summary' => null,
                'records' => [],
            ]);
        }

        $allowedStudentIds = $guardian->students()
            ->where('students.is_active', true)
            ->pluck('students.id');

        if ($allowedStudentIds->isEmpty()) {
            return response()->json([
                'term' => $this->termPayload($term),
                'guardian' => $this->guardianPayload($guardian),
                'children' => [],
                'student' => null,
                'subjects' => [],
                'selected_subject_id' => null,
                'summary' => null,
                'records' => [],
            ]);
        }

        $studentId = $validated['student_id'] ?? null;

        if (!$studentId) {
            return response()->json([
                'term' => $this->termPayload($term),
                'guardian' => $this->guardianPayload($guardian),
                'children' => $this->childrenPayload($term->id, $allowedStudentIds),
                'student' => null,
                'subjects' => [],
                'selected_subject_id' => null,
                'summary' => null,
                'records' => [],
            ]);
        }

        if (!$allowedStudentIds->contains((int) $studentId)) {
            abort(403, 'ไม่สามารถดูข้อมูลนักเรียนที่ไม่ได้อยู่ในความปกครองของบัญชีนี้');
        }

        $student = Student::query()
            ->with(['studentGroup'])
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
            abort(404, 'ไม่พบข้อมูลรายวิชานี้ของนักเรียนในความปกครอง');
        }

        $summary = $selectedSubjectId
            ? $subjectSummaries->firstWhere('subject_id', (int) $selectedSubjectId)
            : null;

        $records = $selectedSubjectId
            ? $this->attendanceRecords($term->id, $student->id, (int) $selectedSubjectId)
            : collect();

        return response()->json([
            'term' => $this->termPayload($term),
            'guardian' => $this->guardianPayload($guardian),
            'children' => $this->childrenPayload($term->id, $allowedStudentIds),
            'student' => $this->studentPayload($student),
            'subjects' => $subjectSummaries,
            'selected_subject_id' => $selectedSubjectId ? (int) $selectedSubjectId : null,
            'summary' => $summary,
            'records' => $records->values(),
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

    private function childrenPayload(int $academicTermId, $allowedStudentIds)
    {
        $students = Student::query()
            ->with('studentGroup')
            ->whereIn('id', $allowedStudentIds)
            ->orderBy('student_code')
            ->get()
            ->keyBy('id');

        $rows = $this->absenceSummaryQuery($academicTermId)
            ->whereIn('attendance_records.student_id', $allowedStudentIds)
            ->orderByDesc('absence_score')
            ->get()
            ->groupBy('student_id');

        $subjectIds = $rows->flatten(1)->pluck('subject_id')->unique()->values();

        $subjects = Subject::query()
            ->whereIn('id', $subjectIds)
            ->get()
            ->keyBy('id');

        return $students->map(function (Student $student) use ($rows, $subjects) {
            $topRow = optional($rows->get($student->id))->first();
            $subject = $topRow ? $subjects->get($topRow->subject_id) : null;

            return [
                'id' => $student->id,
                'student_id' => $student->id,
                'student_code' => $student->student_code,
                'full_name' => $student->full_name,
                'photo_url' => $student->photo_url,
                'group_name' => $student->studentGroup?->short_name_th,
                'group_code' => $student->studentGroup?->group_code,
                'subject_id' => $subject?->id,
                'subject_code' => $subject?->subject_code,
                'subject_name' => $subject?->name_th,
                'absence_score' => $topRow ? round((float) $topRow->absence_score, 2) : 0,
                'absence_score_label' => $topRow ? $this->formatScore((float) $topRow->absence_score) : '0',
                'absent_count' => $topRow ? (int) $topRow->absent_count : 0,
                'personal_leave_count' => $topRow ? (int) $topRow->personal_leave_count : 0,
                'sick_leave_count' => $topRow ? (int) $topRow->sick_leave_count : 0,
                'late_count' => $topRow ? (int) $topRow->late_count : 0,
            ];
        })->values();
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
            ->whereIn(
                'attendance_records.attendance_status',
                $this->attendanceCalculationService->absenceStatuses()
            )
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

    private function studentPayload(Student $student): array
    {
        return [
            'id' => $student->id,
            'student_code' => $student->student_code,
            'full_name' => $student->full_name,
            'photo_url' => $student->photo_url,
            'group_name' => $student->studentGroup?->short_name_th,
            'group_code' => $student->studentGroup?->group_code,
        ];
    }

    private function guardianPayload($guardian): array
    {
        return [
            'id' => $guardian->id,
            'full_name' => $guardian->full_name,
            'phone' => $guardian->phone,
            'email' => $guardian->email,
        ];
    }

    private function termPayload(AcademicTerm $term): array
    {
        return [
            'id' => $term->id,
            'term' => $term->term ?? $term->term_no ?? null,
            'display_name' => $term->display_name ?? $this->fallbackTermDisplayName($term),
        ];
    }

    private function fallbackTermDisplayName(AcademicTerm $term): string
    {
        $termNo = $term->term ?? $term->term_no ?? '-';
        $year = $term->academicYear?->year ?? $term->academicYear?->name_th ?? '';

        return trim("{$termNo}/{$year}", '/');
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
