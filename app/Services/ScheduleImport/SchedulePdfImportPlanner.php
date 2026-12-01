<?php

namespace App\Services\ScheduleImport;

use App\Models\ClassSchedule;
use App\Models\StudentGroup;
use App\Models\Subject;
use App\Models\Teacher;

/**
 * ตรวจสอบข้อมูลจริงจาก DB โดยไม่แก้ไขข้อมูล (ใช้ซ้ำทั้ง preview และ commit)
 */
final class SchedulePdfImportPlanner
{
    public function analyze(array $parsed, int $academicTermId, Teacher $teacher, bool $canCreateSubjects): array
    {
        $codes = array_values(array_unique(array_column($parsed['schedules'], 'subject_code')));
        $groupCodes = [];
        foreach ($parsed['schedules'] as $row) {
            $groupCodes = array_merge($groupCodes, $row['group_codes']);
        }
        $groupCodes = array_values(array_unique($groupCodes));

        $subjects = Subject::query()->whereIn('subject_code', $codes)->get()->keyBy('subject_code');
        $groups = StudentGroup::query()->whereIn('group_code', $groupCodes)->get()->keyBy('group_code');
        $existing = ClassSchedule::query()
            ->with(['studentGroups', 'subject'])
            ->where('teacher_id', $teacher->id)
            ->where('academic_term_id', $academicTermId)
            ->where('is_active', true)
            ->get();

        $out = [];
        foreach ($parsed['schedules'] as $row) {
            $code = $row['subject_code'];
            $subject = $subjects->get($code);
            $status = 'ready';
            $issues = $row['warnings'];
            $ids = [];
            foreach ($row['group_codes'] as $groupCode) {
                $group = $groups->get($groupCode);
                if (!$group || !$group->is_active || $group->status !== 'studying') {
                    $issues[] = 'ไม่พบกลุ่มเรียนที่กำลังศึกษา: ' . $groupCode;
                } else {
                    $ids[] = $group->id;
                }
            }
            if ($subject && ($subject->status !== 'active' ||
                ((int) $subject->department_id !== (int) $teacher->department_id && !$subject->allow_cross_department))) {
                $issues[] = 'รายวิชามีอยู่ แต่ไม่เปิดใช้หรือไม่อนุญาตให้ใช้ข้ามแผนก';
            }
            if ($subject && trim((string) $subject->name_th) !== trim((string) $row['subject_name'])) {
                $issues[] = 'ชื่อรายวิชาใน PDF ไม่ตรงกับชื่อในฐานข้อมูล กรุณาตรวจสอบรหัสวิชา ' . $code;
            }
            if (!$subject && !$canCreateSubjects) {
                $issues[] = 'รายวิชายังไม่มี และผู้ใช้ไม่มีสิทธิ์สร้างจากการนำเข้า';
            }

            foreach ($existing as $saved) {
                if ((int) $saved->day_of_week !== $row['day_of_week']) continue;
                $overlap = (int) $saved->period_start <= $row['period_end'] &&
                    $row['period_start'] <= (int) $saved->period_end;
                if (!$overlap) continue;
                $sameSlot = (int) $saved->period_start === $row['period_start'] &&
                    (int) $saved->period_end === $row['period_end'];
                $sameCode = $saved->subject?->subject_code === $code;
                $sameRoom = trim((string) $saved->room) === trim((string) $row['room']);
                $existingIds = $saved->studentGroups->pluck('id')->map(fn($v) => (int) $v)->sort()->values()->all();
                $incomingIds = array_values(array_unique(array_map('intval', $ids)));
                sort($incomingIds);
                if ($sameSlot && $sameCode && $sameRoom && $existingIds === $incomingIds && count($ids) === count($row['group_codes'])) {
                    $status = 'skip'; // ซ้ำครบทุกด้าน — ห้ามสร้างซ้ำ
                    $issues = [];
                    break;
                }
                $issues[] = 'เวลาทับตารางสอนเดิม #' . $saved->id . ' (ไม่แก้หรือรวมกับข้อมูลเดิมอัตโนมัติ)';
            }
            if ($status !== 'skip') {
                $issues = array_values(array_unique($issues));
                $status = $issues ? 'blocked' : ($subject ? 'ready' : 'create_subject');
            }
            $out[] = $row + [
                'key' => $this->keyFor($row),
                'status' => $status, 'issues' => $issues,
                'subject_id' => $subject?->id,
                'student_group_ids' => $ids,
            ];
        }

        $subjectCatalog = [];
        foreach ($parsed['subjects'] as $subject) {
            if (!in_array($subject['code'], $codes, true)) continue;
            if ($subjects->has($subject['code'])) continue;
            $subjectCatalog[] = $subject;
        }

        return [
            'schedules' => $out,
            'new_subjects' => $subjectCatalog,
            'missing_group_codes' => array_values(array_filter($groupCodes, fn($code) => !$groups->has($code))),
            'stats' => [
                'rows' => $parsed['raw_rows_count'],
                'merged_slots' => count($out),
                'shared_slots' => count(array_filter($out, fn($v) => count($v['group_codes']) > 1)),
                'ready' => count(array_filter($out, fn($v) => in_array($v['status'], ['ready', 'create_subject'], true))),
                'skipped' => count(array_filter($out, fn($v) => $v['status'] === 'skip')),
                'blocked' => count(array_filter($out, fn($v) => $v['status'] === 'blocked')),
            ],
        ];
    }

    public function keyFor(array $row): string
    {
        return implode(':', [$row['day_of_week'], $row['period_start'], $row['period_end'], $row['subject_code']]);
    }
}
