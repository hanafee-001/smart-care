<?php

namespace Database\Seeders;

use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class RobotImronDemoDataSeeder extends Seeder
{
    private const IMRON_USERNAME = '1948907211922';
    private const CYCLE_NAME = 'นิเทศการสอน ภาคเรียนที่ 2/2569 (แผนกเทคโนโลยีธุรกิจดิจิทัล)';

    public function run(): void
    {
        $user = DB::table('users')->where('username', self::IMRON_USERNAME)->first();
        if (! $user) {
            throw new RuntimeException('ไม่พบบัญชี username ' . self::IMRON_USERNAME);
        }

        $teacher = DB::table('teachers')->where('user_id', $user->id)->first();
        if (! $teacher) {
            throw new RuntimeException('ไม่พบข้อมูลครูสำหรับ user_id ' . $user->id);
        }

        $term = DB::table('academic_terms')->where('is_current', 1)->where('is_active', 1)->first();
        if (! $term) {
            throw new RuntimeException('ไม่พบภาคเรียนปัจจุบัน (academic_terms.is_current = 1)');
        }

        $teacherId = (int) $teacher->id;
        $userId = (int) $user->id;
        $termId = (int) $term->id;

        $advisedGroupIds = DB::table('student_group_advisors')
            ->where('teacher_id', $teacherId)
            ->pluck('student_group_id')
            ->map(fn ($id) => (int) $id)
            ->values()
            ->all();

        $extraDeptGroups = DB::table('student_groups')
            ->where('department_id', $teacher->department_id)
            ->where('is_active', 1)
            ->where('status', 'studying')
            ->whereNotIn('id', $advisedGroupIds)
            ->orderBy('id')
            ->limit(2)
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $allGroupIds = array_values(array_unique(array_merge($advisedGroupIds, $extraDeptGroups)));

        $subjectCodes = [
            '31910-0003', // การสร้างเว็บไซต์
            '31910-2002', // ระบบจัดการฐานข้อมูล
            '31910-2008', // การประยุกต์ AI สำหรับงานธุรกิจ
            '31910-2027', // การพัฒนาระบบพาณิชย์อิเล็กทรอนิกส์
            '21910-2016', // การสร้างเว็บไซต์สำหรับธุรกิจดิจิทัล
            '21910-2001', // ระบบปฏิบัติการคอมพิวเตอร์
        ];
        $subjects = DB::table('subjects')
            ->whereIn('subject_code', $subjectCodes)
            ->where('status', 'active')
            ->get()
            ->keyBy('subject_code');

        foreach ($subjectCodes as $code) {
            if (! $subjects->has($code)) {
                throw new RuntimeException("ไม่พบรายวิชา {$code} ในตาราง subjects");
            }
        }

        $groupsByCode = DB::table('student_groups')
            ->whereIn('id', $allGroupIds)
            ->get()
            ->keyBy('group_code');

        $gAdvised1 = $groupsByCode->get('683191001')->id ?? $advisedGroupIds[0];
        $gAdvised2 = $groupsByCode->get('692021104')->id ?? ($advisedGroupIds[1] ?? $gAdvised1);
        $gAdvised3 = $groupsByCode->get('692021103')->id ?? ($advisedGroupIds[2] ?? $gAdvised1);
        $gExtra1 = $extraDeptGroups[0] ?? $gAdvised1;
        $gExtra2 = $extraDeptGroups[1] ?? $gAdvised2;

        $startDate = Carbon::parse($term->start_date, 'Asia/Bangkok')->startOfDay();
        $today = Carbon::now('Asia/Bangkok')->startOfDay();
        $endDate = $today->copy()->subDay(); // up to yesterday so every submitted session is a completed school day
        if ($endDate->lt($startDate)) {
            $endDate = $startDate->copy();
        }
        $termEnd = Carbon::parse($term->end_date, 'Asia/Bangkok')->startOfDay();
        if ($endDate->gt($termEnd)) {
            $endDate = $termEnd->copy();
        }

        DB::transaction(function () use (
            $teacherId,
            $userId,
            $termId,
            $advisedGroupIds,
            $subjects,
            $gAdvised1,
            $gAdvised2,
            $gAdvised3,
            $gExtra1,
            $gExtra2,
            $startDate,
            $endDate
        ) {
            $now = now();

            // 1. Idempotent cleanup of previous demo data for Imron in this term
            // Delete supervision first because submissions reference class_schedule_student_groups.
            $oldCycleIds = DB::table('teaching_supervision_cycles')
                ->where('academic_term_id', $termId)
                ->where('name', self::CYCLE_NAME)
                ->pluck('id')
                ->all();

            if (! empty($oldCycleIds)) {
                $oldAssignIds = DB::table('teaching_supervision_assignments')->whereIn('cycle_id', $oldCycleIds)->pluck('id')->all();
                if (! empty($oldAssignIds)) {
                    $oldSubIds = DB::table('teaching_supervision_submissions')->whereIn('assignment_id', $oldAssignIds)->pluck('id')->all();
                    if (! empty($oldSubIds)) {
                        $oldEvalIds = DB::table('teaching_supervision_evaluations')->whereIn('submission_id', $oldSubIds)->pluck('id')->all();
                        if (! empty($oldEvalIds)) {
                            DB::table('teaching_supervision_evaluation_scores')->whereIn('evaluation_id', $oldEvalIds)->delete();
                            DB::table('teaching_supervision_evaluations')->whereIn('id', $oldEvalIds)->delete();
                        }
                        DB::table('teaching_supervision_submissions')->whereIn('id', $oldSubIds)->delete();
                    }
                    DB::table('teaching_supervision_assignments')->whereIn('id', $oldAssignIds)->delete();
                }
                $oldTeamIds = DB::table('teaching_supervision_teams')->whereIn('cycle_id', $oldCycleIds)->pluck('id')->all();
                if (! empty($oldTeamIds)) {
                    DB::table('teaching_supervision_team_members')->whereIn('team_id', $oldTeamIds)->delete();
                    DB::table('teaching_supervision_teams')->whereIn('id', $oldTeamIds)->delete();
                }
                $oldSecIds = DB::table('teaching_supervision_form_sections')->whereIn('cycle_id', $oldCycleIds)->pluck('id')->all();
                if (! empty($oldSecIds)) {
                    DB::table('teaching_supervision_form_items')->whereIn('section_id', $oldSecIds)->delete();
                    DB::table('teaching_supervision_form_sections')->whereIn('id', $oldSecIds)->delete();
                }
                DB::table('teaching_supervision_cycles')->whereIn('id', $oldCycleIds)->delete();
            }

            $oldScheduleIds = DB::table('class_schedules')
                ->where('academic_term_id', $termId)
                ->where('teacher_id', $teacherId)
                ->pluck('id')
                ->all();

            if (! empty($oldScheduleIds)) {
                $oldAttSessionIds = DB::table('attendance_sessions')
                    ->whereIn('class_schedule_id', $oldScheduleIds)
                    ->pluck('id')
                    ->all();
                if (! empty($oldAttSessionIds)) {
                    DB::table('attendance_records')->whereIn('attendance_session_id', $oldAttSessionIds)->delete();
                    DB::table('attendance_sessions')->whereIn('id', $oldAttSessionIds)->delete();
                }
                DB::table('class_schedule_student_groups')->whereIn('class_schedule_id', $oldScheduleIds)->delete();
                DB::table('class_schedules')->whereIn('id', $oldScheduleIds)->delete();
            }

            if (! empty($advisedGroupIds)) {
                $oldMorningIds = DB::table('morning_assembly_sessions')
                    ->where('academic_term_id', $termId)
                    ->whereIn('student_group_id', $advisedGroupIds)
                    ->pluck('id')
                    ->all();
                if (! empty($oldMorningIds)) {
                    DB::table('morning_assembly_records')->whereIn('morning_assembly_session_id', $oldMorningIds)->delete();
                    DB::table('morning_assembly_sessions')->whereIn('id', $oldMorningIds)->delete();
                }
                DB::table('morning_assembly_group_settings')
                    ->where('academic_term_id', $termId)
                    ->whereIn('student_group_id', $advisedGroupIds)
                    ->delete();
            }

            // 2. Class schedules (Mon–Fri, 10 sessions/week across 5 groups)
            $scheduleSpecs = [
                // Monday
                ['day' => 1, 'start' => 1, 'end' => 3, 'room' => 'COM-401', 'code' => '31910-0003', 'group_id' => $gAdvised1, 'desc' => 'ปฏิบัติการสร้างเว็บไซต์ ปวส.'],
                ['day' => 1, 'start' => 5, 'end' => 7, 'room' => 'COM-402', 'code' => '21910-2016', 'group_id' => $gAdvised2, 'desc' => 'การสร้างเว็บไซต์สำหรับธุรกิจดิจิทัล'],
                // Tuesday
                ['day' => 2, 'start' => 1, 'end' => 3, 'room' => 'COM-401', 'code' => '31910-2002', 'group_id' => $gAdvised1, 'desc' => 'ระบบจัดการฐานข้อมูลและ SQL'],
                ['day' => 2, 'start' => 5, 'end' => 7, 'room' => 'COM-403', 'code' => '21910-2001', 'group_id' => $gAdvised3, 'desc' => 'ระบบปฏิบัติการคอมพิวเตอร์เบื้องต้น'],
                // Wednesday
                ['day' => 3, 'start' => 2, 'end' => 4, 'room' => 'COM-401', 'code' => '31910-2008', 'group_id' => $gAdvised1, 'desc' => 'การประยุกต์ AI สำหรับงานธุรกิจ'],
                ['day' => 3, 'start' => 6, 'end' => 8, 'room' => 'COM-402', 'code' => '21910-2016', 'group_id' => $gExtra1,   'desc' => 'การสร้างเว็บไซต์สำหรับธุรกิจดิจิทัล (กลุ่ม ทธด.)'],
                // Thursday
                ['day' => 4, 'start' => 1, 'end' => 3, 'room' => 'COM-402', 'code' => '21910-2001', 'group_id' => $gExtra2,   'desc' => 'ระบบปฏิบัติการคอมพิวเตอร์ (กลุ่ม ทธด.)'],
                ['day' => 4, 'start' => 5, 'end' => 7, 'room' => 'COM-403', 'code' => '21910-2016', 'group_id' => $gAdvised3, 'desc' => 'การสร้างเว็บไซต์สำหรับธุรกิจดิจิทัล'],
                // Friday
                ['day' => 5, 'start' => 1, 'end' => 3, 'room' => 'COM-401', 'code' => '31910-2027', 'group_id' => $gAdvised1, 'desc' => 'การพัฒนาระบบพาณิชย์อิเล็กทรอนิกส์'],
                ['day' => 5, 'start' => 5, 'end' => 6, 'room' => 'COM-402', 'code' => '21910-2001', 'group_id' => $gAdvised2, 'desc' => 'ระบบปฏิบัติการคอมพิวเตอร์'],
            ];

            $createdSchedules = [];
            foreach ($scheduleSpecs as $spec) {
                $subjectId = (int) $subjects->get($spec['code'])->id;
                $scheduleId = DB::table('class_schedules')->insertGetId([
                    'academic_term_id' => $termId,
                    'subject_id' => $subjectId,
                    'teacher_id' => $teacherId,
                    'day_of_week' => $spec['day'],
                    'period_start' => $spec['start'],
                    'period_end' => $spec['end'],
                    'room' => $spec['room'],
                    'status' => 'active',
                    'is_active' => 1,
                    'description' => $spec['desc'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
                $pivotId = DB::table('class_schedule_student_groups')->insertGetId([
                    'class_schedule_id' => $scheduleId,
                    'student_group_id' => $spec['group_id'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
                $createdSchedules[] = $spec + [
                    'schedule_id' => $scheduleId,
                    'pivot_id' => $pivotId,
                    'subject_id' => $subjectId,
                ];
            }

            // Load active studying students per group
            $groupIdsUsed = array_values(array_unique(array_merge(
                $advisedGroupIds,
                array_column($createdSchedules, 'group_id')
            )));
            $studentsByGroup = [];
            foreach ($groupIdsUsed as $gid) {
                $studentsByGroup[$gid] = DB::table('students')
                    ->where('student_group_id', $gid)
                    ->where('is_active', 1)
                    ->where('status', 'studying')
                    ->orderBy('id')
                    ->get(['id', 'student_code', 'first_name', 'last_name'])
                    ->values()
                    ->all();
            }

            // 3. Attendance sessions & records (from term start to endDate)
            $attRecordBatch = [];
            foreach ($createdSchedules as $sch) {
                $students = $studentsByGroup[$sch['group_id']] ?? [];
                if (empty($students)) {
                    continue;
                }

                $sessionIndex = 0;
                for ($d = $startDate->copy(); $d->lte($endDate); $d->addDay()) {
                    if ((int) $d->dayOfWeekIso !== (int) $sch['day']) {
                        continue;
                    }
                    $sessionIndex++;
                    $dateStr = $d->toDateString();
                    $startHour = 7 + (int) $sch['start']; // period 1 ~ 08:30
                    $endHour = 8 + (int) $sch['end'];
                    $startedAt = $d->copy()->setTime($startHour, 30, 0);
                    $endedAt = $d->copy()->setTime(min($endHour, 17), 30, 0);
                    $submittedAt = $endedAt->copy()->addMinutes(10);

                    $sessionId = DB::table('attendance_sessions')->insertGetId([
                        'academic_term_id' => $termId,
                        'class_schedule_id' => $sch['schedule_id'],
                        'subject_id' => $sch['subject_id'],
                        'teacher_id' => $teacherId,
                        'student_group_id' => $sch['group_id'],
                        'session_date' => $dateStr,
                        'period_start' => $sch['start'],
                        'period_end' => $sch['end'],
                        'started_at' => $startedAt,
                        'ended_at' => $endedAt,
                        'submitted_at' => $submittedAt,
                        'locked_at' => null,
                        'status' => 'submitted',
                        'remark' => 'เช็กชื่อประจำสัปดาห์ที่ ' . $sessionIndex,
                        'created_by' => $userId,
                        'updated_by' => $userId,
                        'created_at' => $submittedAt,
                        'updated_at' => $submittedAt,
                    ]);

                    $studentCount = count($students);
                    foreach ($students as $idx => $st) {
                        [$status, $remark] = $this->classAttendanceOutcome($idx, $studentCount, $sessionIndex, $sch['schedule_id']);
                        $checkinTime = in_array($status, ['present', 'late'], true)
                            ? $startedAt->copy()->addMinutes($status === 'late' ? 18 : 3)->format('H:i:s')
                            : null;

                        $attRecordBatch[] = [
                            'attendance_session_id' => $sessionId,
                            'student_id' => $st->id,
                            'attendance_status' => $status,
                            'checkin_time' => $checkinTime,
                            'remark' => $remark,
                            'created_at' => $submittedAt,
                            'updated_at' => $submittedAt,
                        ];

                        if (count($attRecordBatch) >= 500) {
                            DB::table('attendance_records')->insert($attRecordBatch);
                            $attRecordBatch = [];
                        }
                    }
                }
            }
            if (! empty($attRecordBatch)) {
                DB::table('attendance_records')->insert($attRecordBatch);
            }

            // 4. Morning assembly settings, sessions & records for Imron's 3 advised groups
            $morningRecordBatch = [];
            foreach ($advisedGroupIds as $gid) {
                DB::table('morning_assembly_group_settings')->insert([
                    'academic_term_id' => $termId,
                    'student_group_id' => $gid,
                    'is_required' => 1,
                    'exempt_type' => null,
                    'note' => 'กลุ่มในที่ปรึกษาของนายอิมรอน สุหลง',
                    'managed_by' => $userId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);

                $students = $studentsByGroup[$gid] ?? [];
                if (empty($students)) {
                    continue;
                }

                $dayCounter = 0;
                for ($d = $startDate->copy(); $d->lte($endDate); $d->addDay()) {
                    if ($d->isWeekend()) {
                        continue;
                    }
                    $dayCounter++;
                    $weekNo = (int) floor($startDate->diffInDays($d) / 7) + 1;
                    $submittedAt = $d->copy()->setTime(8, 15, 0);

                    $mSessionId = DB::table('morning_assembly_sessions')->insertGetId([
                        'academic_term_id' => $termId,
                        'student_group_id' => $gid,
                        'session_date' => $d->toDateString(),
                        'week_no' => $weekNo,
                        'status' => 'submitted',
                        'submitted_at' => $submittedAt,
                        'locked_at' => null,
                        'created_by' => $userId,
                        'updated_by' => $userId,
                        'remark' => 'เช็กชื่อกิจกรรมหน้าเสาธง สัปดาห์ที่ ' . $weekNo,
                        'created_at' => $submittedAt,
                        'updated_at' => $submittedAt,
                    ]);

                    $studentCount = count($students);
                    foreach ($students as $idx => $st) {
                        [$mStatus, $mRemark] = $this->morningAssemblyOutcome($idx, $studentCount, $dayCounter, $gid);
                        $morningRecordBatch[] = [
                            'morning_assembly_session_id' => $mSessionId,
                            'student_id' => $st->id,
                            'status' => $mStatus,
                            'checked_at' => $submittedAt,
                            'remark' => $mRemark,
                            'created_at' => $submittedAt,
                            'updated_at' => $submittedAt,
                        ];

                        if (count($morningRecordBatch) >= 500) {
                            DB::table('morning_assembly_records')->insert($morningRecordBatch);
                            $morningRecordBatch = [];
                        }
                    }
                }
            }
            if (! empty($morningRecordBatch)) {
                DB::table('morning_assembly_records')->insert($morningRecordBatch);
            }

            // 5. Teaching Supervision (full cycle, rubric, teams, assignments, submissions, evaluations)
            $this->seedTeachingSupervision($termId, $teacherId, $userId, $createdSchedules, $now);
        });
    }

    /**
     * Deterministic tiered attendance outcomes so high-risk (>=3), watchlist (2-2.75), and normal students
     * are clearly distinguishable across subjects.
     */
    private function classAttendanceOutcome(int $studentIdx, int $groupSize, int $sessionIdx, int $scheduleId): array
    {
        $highRiskCount = $groupSize >= 10 ? 3 : 1;
        $watchlistEnd = $highRiskCount + ($groupSize >= 10 ? 2 : 1);

        // Tier 1: High-risk students (weighted absence >= 3.25 - 5.50 across ~7 sessions)
        if ($studentIdx === 0) {
            if (in_array($sessionIdx, [1, 2, 4, 5, 7], true)) {
                return ['absent', 'ขาดเรียนต่อเนื่อง ควรติดตามและแจ้งผู้ปกครอง'];
            }
            if ($sessionIdx === 3) {
                return ['late', 'เข้าเรียนสายเกิน 15 นาที'];
            }
            return ['present', null];
        }

        if ($studentIdx < $highRiskCount) {
            if (in_array($sessionIdx, [2, 4, 6], true)) {
                return ['absent', 'ขาดเรียนโดยไม่แจ้งลา'];
            }
            if ($sessionIdx === 5) {
                return ['personal_leave', 'ลากิจธุระทางบ้าน'];
            }
            if ($sessionIdx === 7) {
                return ['late', 'มาสาย'];
            }
            return ['present', null];
        }

        // Tier 2: Watchlist / borderline students (weighted absence ~ 2.0 - 2.5)
        if ($studentIdx < $watchlistEnd) {
            if (in_array($sessionIdx, [3, 6], true)) {
                return ['absent', 'ขาดเรียน (กลุ่มเฝ้าระวัง)'];
            }
            if ($sessionIdx === 4) {
                return ['sick_leave', 'ลาป่วย'];
            }
            return ['present', null];
        }

        // Tier 3: Normal students (mostly present, occasional late/sick_leave)
        $hash = ($studentIdx * 13 + $sessionIdx * 7 + $scheduleId * 3) % 19;
        if ($hash === 0) {
            return ['sick_leave', 'ลาป่วย มีใบรับรองแพทย์'];
        }
        if ($hash === 1) {
            return ['late', 'มาสายเล็กน้อย'];
        }
        if ($hash === 2) {
            return ['personal_leave', 'ลากิจ'];
        }
        return ['present', null];
    }

    private function morningAssemblyOutcome(int $studentIdx, int $groupSize, int $dayIdx, int $groupId): array
    {
        $highRiskCount = $groupSize >= 10 ? 3 : 1;
        $watchlistEnd = $highRiskCount + ($groupSize >= 10 ? 2 : 1);

        if ($studentIdx === 0) {
            if ($dayIdx % 3 === 0) {
                return ['absent', 'ไม่มาเข้าแถวตอนเช้า'];
            }
            if ($dayIdx % 5 === 0) {
                return ['late', 'มาสายหลังเคารพธงชาติ'];
            }
            return ['present', null];
        }

        if ($studentIdx < $highRiskCount) {
            if ($dayIdx % 4 === 0) {
                return ['absent', 'ขาดเข้าแถวตอนเช้า'];
            }
            if ($dayIdx % 6 === 0) {
                return ['late', 'มาสาย'];
            }
            return ['present', null];
        }

        if ($studentIdx < $watchlistEnd) {
            if ($dayIdx % 7 === 0) {
                return ['absent', 'ขาดเข้าแถว'];
            }
            if ($dayIdx % 9 === 0) {
                return ['late', 'มาสาย'];
            }
            return ['present', null];
        }

        $hash = ($studentIdx * 11 + $dayIdx * 5 + $groupId) % 23;
        if ($hash === 0) {
            return ['sick_leave', 'ลาป่วย'];
        }
        if ($hash === 1) {
            return ['late', 'มาสาย'];
        }
        return ['present', null];
    }

    private function seedTeachingSupervision(
        int $termId,
        int $imronTeacherId,
        int $imronUserId,
        array $createdSchedules,
        $now
    ): void {
        $adminUserId = (int) (DB::table('users')->where('username', '3939301464493')->value('id') ?? $imronUserId);
        $chairUser = DB::table('users')->where('id', 7)->first();   // นายรภัทรธรณ์ ชุมแก้ว
        $memberUser = DB::table('users')->where('id', 37)->first(); // นางดวงใจ งามศิริ
        $secUser = DB::table('users')->where('id', 17)->first();    // นางสาวแวเมาะห์ เจะหาด
        $sec2User = DB::table('users')->where('id', 24)->first();   // นายอารีฟีน คาเรง
        $colleagueTeacher = DB::table('teachers')->where('id', 22)->first(); // นายฟาริด สุรพงษ์

        $cycleId = DB::table('teaching_supervision_cycles')->insertGetId([
            'academic_term_id' => $termId,
            'name' => self::CYCLE_NAME,
            'submission_start_date' => '2026-11-02',
            'submission_end_date' => '2026-11-30',
            'evaluation_start_date' => '2026-11-16',
            'evaluation_end_date' => '2026-12-25',
            'status' => 'evaluation_open',
            'description' => 'รอบนิเทศการจัดการเรียนการสอน ภาคเรียนที่ 2/2569 แผนกเทคโนโลยีธุรกิจดิจิทัล เพื่อพัฒนาคุณภาพการสอนและการดูแลผู้เรียนกลุ่มเสี่ยง',
            'created_by' => $adminUserId,
            'updated_by' => $adminUserId,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $sectionsSpec = [
            [
                'title' => 'ตอนที่ 1 การวางแผนและการจัดทำแผนการจัดการเรียนรู้',
                'description' => 'ประเมินความสอดคล้องของจุดประสงค์ เนื้อหา และกิจกรรมการเรียนรู้ตามหลักสูตรฐานสมรรถนะ',
                'items' => [
                    ['1.1', 'วิเคราะห์หลักสูตรและกำหนดจุดประสงค์การเรียนรู้เชิงสมรรถนะได้ชัดเจน'],
                    ['1.2', 'ออกแบบกิจกรรมการเรียนรู้เน้นผู้เรียนเป็นสำคัญและปฏิบัติจริง (Active Learning)'],
                    ['1.3', 'เตรียมสื่อ อุปกรณ์ และใบงานสอดคล้องกับรายวิชาและสภาพจริงของสถานศึกษา'],
                ],
            ],
            [
                'title' => 'ตอนที่ 2 การจัดกิจกรรมการเรียนรู้และการใช้เทคโนโลยี',
                'description' => 'ประเมินทักษะการถ่ายทอด การกระตุ้นการมีส่วนร่วม และการบูรณาการเทคโนโลยีดิจิทัล',
                'items' => [
                    ['2.1', 'นำเข้าสู่บทเรียนได้น่าสนใจและเชื่อมโยงกับประสบการณ์หรืออาชีพจริง'],
                    ['2.2', 'ใช้สื่อดิจิทัลและเครื่องมือ AI ประกอบการสอนอย่างเหมาะสมและปลอดภัย'],
                    ['2.3', 'เปิดโอกาสให้ผู้เรียนซักถาม แลกเปลี่ยนความคิดเห็น และลงมือปฏิบัติ'],
                ],
            ],
            [
                'title' => 'ตอนที่ 3 การวัดประเมินผลและการดูแลช่วยเหลือผู้เรียน',
                'description' => 'ประเมินการตรวจติดตามผลการเรียนและการดูแลผู้เรียนที่มีความเสี่ยงทางการเรียน',
                'items' => [
                    ['3.1', 'ใช้เครื่องมือวัดและประเมินผลตรงตามจุดประสงค์การเรียนรู้'],
                    ['3.2', 'ให้ข้อมูลย้อนกลับ (Feedback) เพื่อพัฒนาทักษะผู้เรียนอย่างสร้างสรรค์'],
                    ['3.3', 'ติดตามและวางแผนช่วยเหลือผู้เรียนที่มีความเสี่ยงด้านเวลาเรียนหรือผลการเรียน'],
                ],
            ],
        ];

        $formItemIds = [];
        foreach ($sectionsSpec as $sIdx => $sec) {
            $sectionId = DB::table('teaching_supervision_form_sections')->insertGetId([
                'cycle_id' => $cycleId,
                'title' => $sec['title'],
                'description' => $sec['description'],
                'sort_order' => $sIdx + 1,
                'is_active' => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
            foreach ($sec['items'] as $iIdx => [$itemNo, $desc]) {
                $formItemIds[] = DB::table('teaching_supervision_form_items')->insertGetId([
                    'section_id' => $sectionId,
                    'item_no' => $itemNo,
                    'description' => $desc,
                    'requires_note' => 0,
                    'note_label' => 'ข้อสังเกตเพิ่มเติม',
                    'teacher_evidence_key' => null,
                    'weight' => 1.00,
                    'sort_order' => $iIdx + 1,
                    'is_active' => 1,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        // Team 1: Evaluates Imron
        $team1Id = DB::table('teaching_supervision_teams')->insertGetId([
            'cycle_id' => $cycleId,
            'name' => 'คณะกรรมการนิเทศ แผนกเทคโนโลยีธุรกิจดิจิทัล ชุดที่ 1',
            'description' => 'รับผิดชอบนิเทศครูผู้สอนกลุ่มวิชาเทคโนโลยีธุรกิจดิจิทัล (ปวส.)',
            'sort_order' => 1,
            'is_active' => 1,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $t1ChairId = DB::table('teaching_supervision_team_members')->insertGetId([
            'team_id' => $team1Id,
            'user_id' => $chairUser ? $chairUser->id : $adminUserId,
            'member_role' => 'chair',
            'sort_order' => 1,
            'is_active' => 1,
            'appointed_at' => '2026-11-01 09:00:00',
            'appointed_by' => $adminUserId,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $t1MemberId = DB::table('teaching_supervision_team_members')->insertGetId([
            'team_id' => $team1Id,
            'user_id' => $memberUser ? $memberUser->id : $adminUserId,
            'member_role' => 'member',
            'sort_order' => 2,
            'is_active' => 1,
            'appointed_at' => '2026-11-01 09:00:00',
            'appointed_by' => $adminUserId,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        if ($secUser) {
            DB::table('teaching_supervision_team_members')->insert([
                'team_id' => $team1Id,
                'user_id' => $secUser->id,
                'member_role' => 'secretary',
                'sort_order' => 3,
                'is_active' => 1,
                'appointed_at' => '2026-11-01 09:00:00',
                'appointed_by' => $adminUserId,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        // Assignment 1: Imron as supervisee (evaluated & released)
        $aiSchedule = collect($createdSchedules)->firstWhere('code', '31910-2008') ?? $createdSchedules[0];
        $imronAssignId = DB::table('teaching_supervision_assignments')->insertGetId([
            'cycle_id' => $cycleId,
            'teacher_id' => $imronTeacherId,
            'team_id' => $team1Id,
            'status' => 'assigned',
            'assigned_by' => $adminUserId,
            'assigned_at' => '2026-11-02 10:00:00',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $imronSubId = DB::table('teaching_supervision_submissions')->insertGetId([
            'assignment_id' => $imronAssignId,
            'class_schedule_id' => $aiSchedule['schedule_id'],
            'class_schedule_student_group_id' => $aiSchedule['pivot_id'],
            'lesson_unit_no' => 'หน่วยที่ 3',
            'lesson_unit_title' => 'การประยุกต์ใช้ Generative AI เพื่อวิเคราะห์ข้อมูลธุรกิจดิจิทัล',
            'learning_outcomes' => 'ผู้เรียนสามารถออกแบบ Prompt วิเคราะห์ข้อมูลลูกค้า และสรุปรายงานธุรกิจด้วยเครื่องมือ AI ได้อย่างถูกต้องและมีจริยธรรม',
            'teaching_methods' => 'Problem-Based Learning และปฏิบัติการแบบกลุ่มย่อยในห้องปฏิบัติการคอมพิวเตอร์',
            'teaching_tools' => 'สไลด์นำเสนอ, ใบงานปฏิบัติการ, ชุดข้อมูลจำลองธุรกิจ, และระบบ Smart Care',
            'additional_note' => 'มีการจัดกลุ่มคละความสามารถเพื่อช่วยเหลือนักเรียนที่มีความเสี่ยงด้านเวลาเรียน',
            'video_source_type' => 'url',
            'video_url' => 'https://example.org/demo/imron-supervision-unit3',
            'video_provider' => 'youtube',
            'video_access_confirmed' => 1,
            'video_duration_confirmed' => 1,
            'status' => 'released',
            'submitted_at' => '2026-11-18 14:30:00',
            'approved_by' => $chairUser ? $chairUser->id : $adminUserId,
            'approved_at' => '2026-11-26 15:00:00',
            'released_by' => $adminUserId,
            'released_at' => '2026-11-27 09:00:00',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $eval1Id = DB::table('teaching_supervision_evaluations')->insertGetId([
            'submission_id' => $imronSubId,
            'team_member_id' => $t1ChairId,
            'evaluator_role_snapshot' => 'chair',
            'evaluator_name_snapshot' => $chairUser ? $chairUser->name : 'ประธานกรรมการนิเทศ',
            'status' => 'submitted',
            'suggestion' => 'การจัดกิจกรรมการเรียนรู้ทันสมัยและเชื่อมโยงกับงานธุรกิจจริงได้ดีมาก ควรเพิ่มเวลาสรุปผลร่วมกันในช่วงท้ายคาบและติดตามนักเรียนที่ขาดเรียนสะสมอย่างต่อเนื่อง',
            'submitted_at' => '2026-11-24 11:20:00',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $eval2Id = DB::table('teaching_supervision_evaluations')->insertGetId([
            'submission_id' => $imronSubId,
            'team_member_id' => $t1MemberId,
            'evaluator_role_snapshot' => 'member',
            'evaluator_name_snapshot' => $memberUser ? $memberUser->name : 'กรรมการนิเทศ',
            'status' => 'submitted',
            'suggestion' => 'ใบงานและสื่อการสอนชัดเจน นักเรียนมีส่วนร่วมดี แนะนำให้เพิ่มแบบฝึกหัดเสริมสำหรับผู้เรียนที่พลาดคาบเรียนก่อนหน้า',
            'submitted_at' => '2026-11-25 14:05:00',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $chairScores = [5, 5, 4, 5, 5, 4, 4, 5, 4];
        $memberScores = [5, 4, 5, 5, 5, 5, 4, 4, 5];
        foreach ($formItemIds as $idx => $itemId) {
            DB::table('teaching_supervision_evaluation_scores')->insert([
                [
                    'evaluation_id' => $eval1Id,
                    'form_item_id' => $itemId,
                    'score' => $chairScores[$idx] ?? 5,
                    'note' => $idx === 8 ? 'มีแผนติดตามผู้เรียนกลุ่มเสี่ยงชัดเจน' : null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'evaluation_id' => $eval2Id,
                    'form_item_id' => $itemId,
                    'score' => $memberScores[$idx] ?? 5,
                    'note' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ]);
        }

        // Team 2: Imron serves as committee evaluator for a colleague
        if ($colleagueTeacher) {
            $team2Id = DB::table('teaching_supervision_teams')->insertGetId([
                'cycle_id' => $cycleId,
                'name' => 'คณะกรรมการนิเทศ แผนกเทคโนโลยีธุรกิจดิจิทัล ชุดที่ 2',
                'description' => 'รับผิดชอบนิเทศครูผู้สอนกลุ่มวิชาเทคโนโลยีธุรกิจดิจิทัล (ปวช.)',
                'sort_order' => 2,
                'is_active' => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $t2ChairId = DB::table('teaching_supervision_team_members')->insertGetId([
                'team_id' => $team2Id,
                'user_id' => $memberUser ? $memberUser->id : $adminUserId,
                'member_role' => 'chair',
                'sort_order' => 1,
                'is_active' => 1,
                'appointed_at' => '2026-11-01 09:00:00',
                'appointed_by' => $adminUserId,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $t2ImronMemberId = DB::table('teaching_supervision_team_members')->insertGetId([
                'team_id' => $team2Id,
                'user_id' => $imronUserId,
                'member_role' => 'member',
                'sort_order' => 2,
                'is_active' => 1,
                'appointed_at' => '2026-11-01 09:00:00',
                'appointed_by' => $adminUserId,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            if ($sec2User) {
                DB::table('teaching_supervision_team_members')->insert([
                    'team_id' => $team2Id,
                    'user_id' => $sec2User->id,
                    'member_role' => 'secretary',
                    'sort_order' => 3,
                    'is_active' => 1,
                    'appointed_at' => '2026-11-01 09:00:00',
                    'appointed_by' => $adminUserId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            $colAssignId = DB::table('teaching_supervision_assignments')->insertGetId([
                'cycle_id' => $cycleId,
                'teacher_id' => $colleagueTeacher->id,
                'team_id' => $team2Id,
                'status' => 'assigned',
                'assigned_by' => $adminUserId,
                'assigned_at' => '2026-11-02 10:15:00',
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $colSubId = DB::table('teaching_supervision_submissions')->insertGetId([
                'assignment_id' => $colAssignId,
                'lesson_unit_no' => 'หน่วยที่ 2',
                'lesson_unit_title' => 'การออกแบบสื่อดิจิทัลสำหรับธุรกิจออนไลน์',
                'learning_outcomes' => 'ผู้เรียนสามารถออกแบบสื่อประชาสัมพันธ์ธุรกิจออนไลน์ด้วยเครื่องมือกราฟิกได้อย่างเหมาะสม',
                'teaching_methods' => 'สาธิตและฝึกปฏิบัติในห้องเรียน',
                'teaching_tools' => 'คอมพิวเตอร์ โปรแกรมออกแบบ และใบงาน',
                'video_source_type' => 'url',
                'video_url' => 'https://example.org/demo/colleague-supervision-unit2',
                'video_provider' => 'youtube',
                'video_access_confirmed' => 1,
                'video_duration_confirmed' => 1,
                'status' => 'in_review',
                'submitted_at' => '2026-11-28 16:00:00',
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $colChairEvalId = DB::table('teaching_supervision_evaluations')->insertGetId([
                'submission_id' => $colSubId,
                'team_member_id' => $t2ChairId,
                'evaluator_role_snapshot' => 'chair',
                'evaluator_name_snapshot' => $memberUser ? $memberUser->name : 'ประธานกรรมการนิเทศ',
                'status' => 'submitted',
                'suggestion' => 'สื่อการสอนน่าสนใจและเหมาะกับระดับ ปวช.',
                'submitted_at' => '2026-12-01 10:30:00',
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            foreach ($formItemIds as $itemId) {
                DB::table('teaching_supervision_evaluation_scores')->insert([
                    'evaluation_id' => $colChairEvalId,
                    'form_item_id' => $itemId,
                    'score' => 4,
                    'note' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            // Pending evaluation assigned to Imron
            DB::table('teaching_supervision_evaluations')->insert([
                'submission_id' => $colSubId,
                'team_member_id' => $t2ImronMemberId,
                'evaluator_role_snapshot' => 'member',
                'evaluator_name_snapshot' => 'นายอิมรอน สุหลง',
                'status' => 'pending',
                'suggestion' => null,
                'submitted_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }
}
