<?php

namespace App\Services\Robot;

use App\Services\Attendance\AttendanceCalculationService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Authorized internal insight reader for Teacher & Admin AI queries.
 * Caller MUST verify authentication & authorization before invoking.
 * Never returns credentials, citizen_id, phone, or email.
 */
final class TeacherInsightService
{
    private const DEPARTMENT_ALIASES = [
        '910' => ['คอม', 'คอมพิวเตอร์', 'คอมธุรกิจ', 'ไอที', 'ดิจิทัล', 'ธุรกิจดิจิทัล', 'ทธด', 'dbt', 'it'],
        '201' => ['บัญชี', 'การบัญชี', 'บช', 'accounting'],
        '202' => ['ตลาด', 'การตลาด', 'marketing'],
        '203' => ['สำนักงาน', 'จัดการสำนักงาน', 'เลขา', 'กจ', 'management'],
        '204' => ['ค้าปลีก', 'ธุรกิจค้าปลีก', 'คป', 'retail'],
        '212' => ['ภาษา', 'ต่างประเทศ', 'ภาษาอังกฤษ', 'ภธ', 'language'],
        '404' => ['คหกรรม', 'คหกรรมศาสตร์', 'home'],
        '407' => ['อาหาร', 'โภชนาการ', 'food'],
        '412' => ['แฟชั่น', 'เสื้อผ้า', 'สิ่งทอ', 'เครื่องแต่งกาย', 'fashion'],
        '100' => ['สามัญ', 'สามัญสัมพันธ์', 'general'],
    ];

    public function __construct(
        private AttendanceCalculationService $calc,
        private AttendanceReadQuery $attendanceQuery,
    ) {}

    public function matches(string $question, ?int $selectedTeacherId = null, bool $isAdmin = false): bool
    {
        if (preg_match('/เสี่ยง|ขาดเรียน|มาสาย|เช็กชื่อ|เช็คชื่อ|เข้าเรียน|เข้าแถว|หน้าเสาธง|ตารางสอน|ตารางเรียน|สอนวิชา|คาบสอน|นิเทศ|ประเมินการสอน|แผนการสอน|ที่ปรึกษา|กลุ่มเรียน|อาจารย์|ครู|ผู้สอน|บุคลากร|ผู้บริหาร|ผู้อำนวยการ|ผอ\.|รองผอ|สถิติ|ภาพรวม|จำนวนนักเรียน|จำนวนนักศึกษา|จำนวนครู|มีนักเรียนกี่คน|มีนักศึกษากี่คน/iu', $question)) {
            return true;
        }

        if ($selectedTeacherId !== null && preg_match('/นักเรียน|นักศึกษา|ของผม|ของฉัน|ของเขา|ของเรา|วันนี้|สัปดาห์นี้|สรุป|รายชื่อ|ติดตาม/iu', $question)) {
            return true;
        }

        if ($this->resolveDepartment($question) !== null && preg_match('/ใคร|กี่คน|กี่กลุ่ม|กลุ่ม|สาขา|วิชา|อาจารย์|ครู|นักเรียน|นักศึกษา|สรุป|ข้อมูล/iu', $question)) {
            return true;
        }

        return $this->findMentionedTeacher($question) !== null;
    }

    public function activeTeachers(): array
    {
        if (! Schema::hasTable('teachers') || ! Schema::hasTable('users')) {
            return [];
        }

        return DB::table('teachers as t')
            ->leftJoin('users as u', 'u.id', '=', 't.user_id')
            ->leftJoin('departments as d', 'd.id', '=', 't.department_id')
            ->where('t.is_active', 1)
            ->orderBy('t.first_name')
            ->orderBy('t.last_name')
            ->get([
                't.id',
                't.prefix',
                't.first_name',
                't.last_name',
                'u.username',
                'd.name_th as department_name',
            ])
            ->map(fn ($r) => [
                'id' => (int) $r->id,
                'name' => trim(($r->prefix ?? '') . ($r->first_name ?? '') . ' ' . ($r->last_name ?? '')),
                'username' => $r->username,
                'department' => $r->department_name,
            ])
            ->all();
    }

    public function gather(string $question, ?int $selectedTeacherId = null, bool $isAdmin = false): array
    {
        // Teacher role is strictly locked to their own teacher_id for personal data;
        // Admin role may target a selected teacher, a mentioned teacher, or institution-wide.
        $targetTeacher = $isAdmin
            ? ($selectedTeacherId !== null ? $this->loadTeacherById($selectedTeacherId) : $this->findMentionedTeacher($question))
            : ($selectedTeacherId !== null ? $this->loadTeacherById($selectedTeacherId) : null);

        $mentionedDept = $this->resolveDepartment($question);

        $wantTeachersDir = (bool) preg_match('/อาจารย์|ครู|ผู้สอน|บุคลากร|หัวหน้าแผนก|สมาชิกแผนก|ใครสอน/iu', $question);
        $wantExecutives = (bool) preg_match('/ผู้บริหาร|ผู้อำนวยการ|ผอ|รองผอ|ฝ่ายบริหาร|โครงสร้างบริหาร/iu', $question);
        $wantOverview = (bool) preg_match('/ภาพรวม|สถิติ|แผนก|สาขา|หลักสูตร|กลุ่มเรียน|ห้องเรียน|รายวิชา|วิชา|จำนวนนักเรียน|จำนวนนักศึกษา|จำนวนครู|ทั้งหมดกี่|มีกี่/iu', $question)
            || ($mentionedDept !== null);
        $wantRisk = (bool) preg_match('/เสี่ยง|ขาดเรียน|มาสาย|เช็กชื่อ|เช็คชื่อ|เข้าเรียน|ติดตาม|ภาพรวม|สรุป/iu', $question)
            || (! $wantTeachersDir && ! $wantExecutives && preg_match('/นักเรียน|นักศึกษา/iu', $question));
        $wantSchedule = (bool) preg_match('/ตารางสอน|ตารางเรียน|สอนวิชา|คาบสอน|ห้องเรียน|วันนี้|สัปดาห์นี้|ภาพรวม|สรุป/iu', $question);
        $wantAssembly = (bool) preg_match('/เข้าแถว|หน้าเสาธง|เสี่ยง|ติดตาม|ภาพรวม|สรุป/iu', $question);
        $wantSupervision = (bool) preg_match('/นิเทศ|ประเมิน|แผนการสอน|ภาพรวม|สรุป/iu', $question);
        $wantRoster = (bool) preg_match('/รายชื่อนักเรียน|รายชื่อนักศึกษา|ลูกศิษย์|นักเรียนในที่ปรึกษา|กลุ่มที่ปรึกษา/iu', $question);

        if (! $wantTeachersDir && ! $wantExecutives && ! $wantOverview && ! $wantRisk && ! $wantSchedule && ! $wantAssembly && ! $wantSupervision && ! $wantRoster) {
            $wantOverview = $wantRisk = $wantSchedule = $wantAssembly = $wantSupervision = true;
        }

        $term = Schema::hasTable('academic_terms') ? $this->attendanceQuery->term() : null;
        $today = Carbon::now('Asia/Bangkok');

        $evidence = [
            'as_of' => $today->toDateString(),
            'viewer_role' => $isAdmin ? 'admin_institution_overview' : 'teacher_personal_and_directory',
            'academic_term' => $term ? ('ภาคเรียนที่ ' . $term->term . ' (' . $term->start_date->toDateString() . ' ถึง ' . $term->end_date->toDateString() . ')') : null,
            'teacher' => $targetTeacher ? [
                'id' => (int) $targetTeacher->id,
                'name' => trim(($targetTeacher->prefix ?? '') . ($targetTeacher->first_name ?? '') . ' ' . ($targetTeacher->last_name ?? '')),
                'department' => $targetTeacher->department_name ?? null,
                'position' => $targetTeacher->position ?? null,
            ] : null,
        ];

        $sources = [];
        $tools = [];

        // 1. Teachers Directory (available to both Teacher & Admin; no private credentials)
        if ($wantTeachersDir && Schema::hasTable('teachers')) {
            $dir = $this->teachersDirectory($mentionedDept);
            $evidence['teachers_directory'] = $dir;
            $tools[] = 'teachers_directory';
            $sources[] = [
                'type' => 'teachers_directory',
                'code' => $mentionedDept ? ('dept:' . $mentionedDept->code) : 'all_teachers',
                'title' => $mentionedDept
                    ? ('รายชื่ออาจารย์แผนก' . $mentionedDept->name_th . ' (' . $dir['total_teachers'] . ' คน)')
                    : ('ทำเนียบอาจารย์ทั้งหมด (' . $dir['total_teachers'] . ' คน)'),
                'text' => '',
                'source' => 'Smart Care Directory',
            ];
        }

        // 2. Executives Directory
        if ($wantExecutives && Schema::hasTable('executives')) {
            $execs = $this->executivesDirectory();
            $evidence['executives_directory'] = $execs;
            $tools[] = 'executives_directory';
            $sources[] = [
                'type' => 'executives_directory',
                'code' => 'executives',
                'title' => 'รายชื่อผู้บริหารวิทยาลัย (' . count($execs) . ' ท่าน)',
                'text' => '',
                'source' => 'Smart Care Directory',
            ];
        }

        // 3. College Overview, Departments, Programs, Student Groups, Subjects
        if ($wantOverview && Schema::hasTable('departments')) {
            $overview = $this->collegeOverview($question, $mentionedDept);
            $evidence['college_overview'] = $overview;
            $tools[] = 'college_overview';
            $sources[] = [
                'type' => 'college_overview',
                'code' => $mentionedDept ? ('dept:' . $mentionedDept->code) : 'college_overview',
                'title' => $mentionedDept
                    ? ('ข้อมูลแผนก' . $mentionedDept->name_th)
                    : ('ภาพรวมข้อมูลวิทยาลัย (' . ($overview['totals']['departments'] ?? 0) . ' แผนก · ' . ($overview['totals']['students'] ?? 0) . ' คน)'),
                'text' => '',
                'source' => 'Smart Care Catalog',
            ];
        }

        // 4. Personal / Teacher-scoped OR Admin institution-wide operational data
        $advisedGroupIds = [];
        $taughtGroupIds = [];

        if ($targetTeacher) {
            $advisedGroups = $this->advisedGroups((int) $targetTeacher->id, $wantRoster);
            $advisedGroupIds = array_column($advisedGroups, 'id');
            $evidence['advised_groups'] = $advisedGroups;

            if ($term && Schema::hasTable('class_schedules')) {
                $schedules = $this->teacherSchedules((int) $targetTeacher->id, (int) $term->id);
                $taughtGroupIds = array_values(array_unique(array_column($schedules, 'group_id')));
                if ($wantSchedule) {
                    $evidence['weekly_schedules'] = $schedules;
                    $evidence['today_day_of_week'] = $today->dayOfWeekIso;
                    $tools[] = 'teacher_schedule';
                    $sources[] = [
                        'type' => 'teacher_schedule',
                        'code' => 'teacher:' . $targetTeacher->id,
                        'title' => 'ตารางสอนของ ' . $evidence['teacher']['name'] . ' (' . count($schedules) . ' คาบ/สัปดาห์)',
                        'text' => '',
                        'source' => 'Smart Care Schedule',
                    ];
                }
            }
        } elseif ($isAdmin && $wantSchedule && $term && Schema::hasTable('class_schedules')) {
            $allSchedules = $this->institutionScheduleSummary((int) $term->id);
            if (! empty($allSchedules)) {
                $evidence['institution_schedules'] = $allSchedules;
                $tools[] = 'teacher_schedule';
                $sources[] = [
                    'type' => 'teacher_schedule',
                    'code' => 'institution',
                    'title' => 'ภาพรวมตารางสอนในระบบ (' . count($allSchedules) . ' ครูผู้สอน)',
                    'text' => '',
                    'source' => 'Smart Care Schedule',
                ];
            }
        }

        // Attendance Risk: Teacher sees only their own advised/taught groups; Admin can see all or filtered by dept/teacher
        $canQueryRisk = $targetTeacher !== null || $isAdmin;
        if ($wantRisk && $canQueryRisk && $term && Schema::hasTable('attendance_sessions') && Schema::hasTable('attendance_records')) {
            $scopeGroupIds = null;
            if ($targetTeacher !== null) {
                $scopeGroupIds = array_values(array_unique(array_merge($advisedGroupIds, $taughtGroupIds)));
            } elseif ($mentionedDept !== null && Schema::hasTable('student_groups')) {
                $scopeGroupIds = DB::table('student_groups')->where('department_id', $mentionedDept->id)->pluck('id')->map(fn ($id) => (int) $id)->all();
            }

            $riskData = $this->attendanceRiskDetail($term, $today, $scopeGroupIds, $advisedGroupIds, $targetTeacher ? (int) $targetTeacher->id : null);
            $evidence['attendance_risk'] = $riskData;
            $tools[] = 'attendance_risk';
            $sources[] = [
                'type' => 'attendance_risk',
                'code' => $targetTeacher ? ('teacher:' . $targetTeacher->id) : 'institution',
                'title' => 'สรุปความเสี่ยงการเข้าเรียน (เสี่ยงสูง ' . count($riskData['high_risk_students']) . ' คน · เฝ้าระวัง ' . count($riskData['watchlist_students']) . ' คน)',
                'text' => '',
                'source' => 'Smart Care Attendance',
            ];
        }

        // Morning Assembly
        if ($wantAssembly && $canQueryRisk && $term && Schema::hasTable('morning_assembly_sessions') && Schema::hasTable('morning_assembly_records')) {
            $assemblyGroupIds = $targetTeacher ? $advisedGroupIds : ($mentionedDept && Schema::hasTable('student_groups')
                ? DB::table('student_groups')->where('department_id', $mentionedDept->id)->pluck('id')->map(fn ($id) => (int) $id)->all()
                : null);
            $assemblyData = $this->morningAssemblySummary($term, $today, $assemblyGroupIds);
            if (! empty($assemblyData['low_attendance_students']) || ! empty($assemblyData['groups'])) {
                $evidence['morning_assembly'] = $assemblyData;
                $tools[] = 'morning_assembly';
                $sources[] = [
                    'type' => 'morning_assembly',
                    'code' => $targetTeacher ? ('advised:' . $targetTeacher->id) : 'institution',
                    'title' => 'สรุปการเข้าแถวตอนเช้า (' . count($assemblyData['groups']) . ' กลุ่ม)',
                    'text' => '',
                    'source' => 'Smart Care Assembly',
                ];
            }
        }

        // Teaching Supervision
        if ($wantSupervision && $canQueryRisk && $term && Schema::hasTable('teaching_supervision_cycles')) {
            $supData = $this->supervisionSummary(
                (int) $term->id,
                $targetTeacher ? (int) $targetTeacher->id : null,
                $targetTeacher ? (int) $targetTeacher->user_id : null,
                $isAdmin && $targetTeacher === null
            );
            if (! empty($supData['cycles'])) {
                $evidence['teaching_supervision'] = $supData;
                $tools[] = 'teaching_supervision';
                $sources[] = [
                    'type' => 'teaching_supervision',
                    'code' => $targetTeacher ? ('teacher:' . $targetTeacher->id) : 'institution',
                    'title' => 'ข้อมูลนิเทศการสอน (' . count($supData['cycles']) . ' รอบ)',
                    'text' => '',
                    'source' => 'Smart Care Supervision',
                ];
            }
        }

        // 5. Internal + Public published knowledge items matching the question
        if (Schema::hasTable('robot_knowledge_items')) {
            $kb = $this->matchingKnowledge($question);
            if (! empty($kb)) {
                $evidence['knowledge_items'] = $kb;
                $tools[] = 'internal_knowledge';
                foreach ($kb as $item) {
                    $sources[] = [
                        'type' => 'knowledge',
                        'code' => $item['slug'],
                        'title' => $item['title'],
                        'text' => '',
                        'source' => 'Smart Care Knowledge',
                    ];
                }
            }
        }

        return [
            'evidence' => $evidence,
            'sources' => $sources,
            'tools' => array_values(array_unique($tools)),
            'fallback_text' => $this->buildFallbackText($evidence),
        ];
    }

    private function resolveDepartment(string $question): ?object
    {
        if (! Schema::hasTable('departments')) {
            return null;
        }

        $depts = DB::table('departments')->where('is_active', 1)->get(['id', 'code', 'name_th', 'short_name_th', 'name_en', 'short_name_en']);
        $qLower = mb_strtolower($question);

        foreach ($depts as $d) {
            foreach ([$d->name_th, $d->short_name_th, $d->name_en, $d->short_name_en] as $name) {
                $n = trim((string) $name);
                if ($n !== '' && mb_strlen($n) >= 2 && mb_stripos($qLower, mb_strtolower($n)) !== false) {
                    return $d;
                }
            }
            $aliases = self::DEPARTMENT_ALIASES[(string) $d->code] ?? [];
            foreach ($aliases as $alias) {
                if (mb_stripos($qLower, mb_strtolower($alias)) !== false) {
                    return $d;
                }
            }
        }

        return null;
    }

    private function teachersDirectory(?object $dept): array
    {
        $q = DB::table('teachers as t')
            ->leftJoin('departments as d', 'd.id', '=', 't.department_id')
            ->where('t.is_active', 1)
            ->orderBy('d.code')
            ->orderBy('t.first_name');

        if ($dept) {
            $q->where('t.department_id', $dept->id);
        }

        $rows = $q->get(['t.id', 't.prefix', 't.first_name', 't.last_name', 't.position', 'd.code as dept_code', 'd.name_th as dept_name']);

        $advisorsMap = [];
        if (Schema::hasTable('student_group_advisors') && Schema::hasTable('student_groups')) {
            $adv = DB::table('student_group_advisors as a')
                ->join('student_groups as g', 'g.id', '=', 'a.student_group_id')
                ->where('g.is_active', 1)
                ->get(['a.teacher_id', 'g.group_code']);
            foreach ($adv as $a) {
                $advisorsMap[(int) $a->teacher_id][] = $a->group_code;
            }
        }

        $byDept = [];
        foreach ($rows as $r) {
            $dName = $r->dept_name ?: 'ไม่ระบุแผนก';
            $byDept[$dName][] = [
                'name' => trim(($r->prefix ?? '') . ($r->first_name ?? '') . ' ' . ($r->last_name ?? '')),
                'position' => $r->position,
                'advised_groups' => $advisorsMap[(int) $r->id] ?? [],
            ];
        }

        return [
            'filtered_department' => $dept ? $dept->name_th : null,
            'total_teachers' => $rows->count(),
            'by_department' => $byDept,
        ];
    }

    private function executivesDirectory(): array
    {
        return DB::table('executives as e')
            ->leftJoin('executive_positions as p', 'p.id', '=', 'e.executive_position_id')
            ->leftJoin('executive_divisions as dv', 'dv.id', '=', 'e.executive_division_id')
            ->where('e.is_active', 1)
            ->orderBy('p.sort_order')
            ->orderBy('e.id')
            ->get(['e.prefix', 'e.first_name', 'e.last_name', 'p.name_th as position', 'dv.name_th as division'])
            ->map(fn ($r) => [
                'name' => trim(($r->prefix ?? '') . ($r->first_name ?? '') . ' ' . ($r->last_name ?? '')),
                'position' => $r->position,
                'division' => $r->division,
            ])
            ->all();
    }

    private function collegeOverview(string $question, ?object $dept): array
    {
        $depts = DB::table('departments')->where('is_active', 1)->orderBy('code')->get(['id', 'code', 'name_th', 'short_name_th', 'name_en']);
        $teacherCounts = Schema::hasTable('teachers')
            ? DB::table('teachers')->where('is_active', 1)->selectRaw('department_id, COUNT(*) as c')->groupBy('department_id')->pluck('c', 'department_id')
            : collect();
        $groupCounts = Schema::hasTable('student_groups')
            ? DB::table('student_groups')->where('is_active', 1)->where('status', 'studying')->selectRaw('department_id, COUNT(*) as c')->groupBy('department_id')->pluck('c', 'department_id')
            : collect();
        $studentCounts = (Schema::hasTable('students') && Schema::hasTable('student_groups'))
            ? DB::table('students as s')->join('student_groups as g', 'g.id', '=', 's.student_group_id')
                ->where('s.is_active', 1)->where('s.status', 'studying')
                ->selectRaw('g.department_id, COUNT(*) as c')->groupBy('g.department_id')->pluck('c', 'department_id')
            : collect();
        $programCounts = Schema::hasTable('programs')
            ? DB::table('programs')->where('is_active', 1)->selectRaw('department_id, COUNT(*) as c')->groupBy('department_id')->pluck('c', 'department_id')
            : collect();

        $deptSummary = $depts->map(fn ($d) => [
            'code' => $d->code,
            'name_th' => $d->name_th,
            'short_name_th' => $d->short_name_th,
            'teachers' => (int) ($teacherCounts[$d->id] ?? 0),
            'programs' => (int) ($programCounts[$d->id] ?? 0),
            'student_groups' => (int) ($groupCounts[$d->id] ?? 0),
            'students' => (int) ($studentCounts[$d->id] ?? 0),
        ])->all();

        $out = [
            'totals' => [
                'departments' => $depts->count(),
                'programs' => Schema::hasTable('programs') ? DB::table('programs')->where('is_active', 1)->count() : 0,
                'subjects' => Schema::hasTable('subjects') ? DB::table('subjects')->where('status', 'active')->count() : 0,
                'teachers' => Schema::hasTable('teachers') ? DB::table('teachers')->where('is_active', 1)->count() : 0,
                'executives' => Schema::hasTable('executives') ? DB::table('executives')->where('is_active', 1)->count() : 0,
                'student_groups' => Schema::hasTable('student_groups') ? DB::table('student_groups')->where('is_active', 1)->where('status', 'studying')->count() : 0,
                'students' => Schema::hasTable('students') ? DB::table('students')->where('is_active', 1)->where('status', 'studying')->count() : 0,
            ],
            'departments' => $deptSummary,
        ];

        if ($dept) {
            $detail = ['department' => $dept->name_th, 'code' => $dept->code];
            if (Schema::hasTable('programs')) {
                $detail['programs'] = DB::table('programs as p')
                    ->leftJoin('education_levels as el', 'el.id', '=', 'p.education_level_id')
                    ->where('p.department_id', $dept->id)->where('p.is_active', 1)
                    ->get(['p.code', 'p.name_th', 'el.short_name_th as level'])
                    ->map(fn ($r) => trim(($r->level ? $r->level . ' ' : '') . $r->name_th . ' (' . $r->code . ')'))
                    ->all();
            }
            if (Schema::hasTable('student_groups')) {
                $detail['student_groups'] = DB::table('student_groups as g')
                    ->where('g.department_id', $dept->id)->where('g.is_active', 1)->where('g.status', 'studying')
                    ->orderBy('g.group_code')
                    ->get(['g.id', 'g.group_code'])
                    ->map(fn ($g) => [
                        'group_code' => $g->group_code,
                        'students' => Schema::hasTable('students')
                            ? DB::table('students')->where('student_group_id', $g->id)->where('is_active', 1)->where('status', 'studying')->count()
                            : 0,
                    ])->all();
            }
            if (Schema::hasTable('subjects')) {
                $detail['sample_subjects'] = DB::table('subjects')
                    ->where('department_id', $dept->id)->where('status', 'active')
                    ->limit(15)->get(['subject_code', 'name_th', 'credit'])
                    ->map(fn ($s) => $s->subject_code . ' ' . $s->name_th . ' (' . $s->credit . ' นก.)')
                    ->all();
            }
            $out['department_detail'] = $detail;
        } elseif (preg_match('/สาขา|หลักสูตร/iu', $question) && Schema::hasTable('programs')) {
            $out['all_programs'] = DB::table('programs as p')
                ->leftJoin('departments as d', 'd.id', '=', 'p.department_id')
                ->leftJoin('education_levels as el', 'el.id', '=', 'p.education_level_id')
                ->where('p.is_active', 1)
                ->orderBy('d.code')->orderBy('p.code')
                ->get(['p.code', 'p.name_th', 'd.name_th as dept', 'el.short_name_th as level'])
                ->map(fn ($r) => ['code' => $r->code, 'name' => $r->name_th, 'level' => $r->level, 'department' => $r->dept])
                ->all();
        }

        return $out;
    }

    private function matchingKnowledge(string $question): array
    {
        $tokens = array_values(array_filter(
            preg_split('/[\s,?.!]+/u', $question) ?: [],
            fn ($t) => mb_strlen($t) >= 2 && ! in_array($t, ['ครับ', 'ค่ะ', 'คะ', 'อะไร', 'บ้าง', 'มี', 'ของ', 'ใน', 'ที่', 'และ', 'ได้', 'ไหม'], true)
        ));
        if (empty($tokens)) {
            return [];
        }

        $rows = DB::table('robot_knowledge_items')
            ->whereIn('status', ['published', 'internal_published'])
            ->orderByDesc('id')
            ->limit(100)
            ->get(['slug', 'title', 'question', 'answer', 'category', 'tags', 'visibility']);

        $scored = [];
        foreach ($rows as $row) {
            $haystack = mb_strtolower($row->title . ' ' . $row->question . ' ' . $row->answer . ' ' . $row->category . ' ' . $row->tags);
            $hits = 0;
            foreach ($tokens as $tok) {
                if (mb_stripos($haystack, mb_strtolower($tok)) !== false) {
                    $hits++;
                }
            }
            if ($hits > 0) {
                $scored[] = [
                    'hits' => $hits,
                    'slug' => $row->slug,
                    'title' => $row->title,
                    'visibility' => $row->visibility,
                    'answer' => mb_substr((string) $row->answer, 0, 800),
                ];
            }
        }
        usort($scored, fn ($a, $b) => $b['hits'] <=> $a['hits']);

        return array_slice($scored, 0, 4);
    }

    private function loadTeacherById(int $teacherId): ?object
    {
        if (! Schema::hasTable('teachers')) {
            return null;
        }

        return DB::table('teachers as t')
            ->leftJoin('users as u', 'u.id', '=', 't.user_id')
            ->leftJoin('departments as d', 'd.id', '=', 't.department_id')
            ->where('t.id', $teacherId)
            ->where('t.is_active', 1)
            ->first(['t.*', 'u.username', 'd.name_th as department_name']);
    }

    private function findMentionedTeacher(string $question): ?object
    {
        if (! Schema::hasTable('teachers') || ! Schema::hasTable('users')) {
            return null;
        }

        $teachers = DB::table('teachers as t')
            ->leftJoin('users as u', 'u.id', '=', 't.user_id')
            ->leftJoin('departments as d', 'd.id', '=', 't.department_id')
            ->where('t.is_active', 1)
            ->get(['t.*', 'u.username', 'd.name_th as department_name']);

        foreach ($teachers as $t) {
            $first = trim((string) ($t->first_name ?? ''));
            $last = trim((string) ($t->last_name ?? ''));
            $username = trim((string) ($t->username ?? ''));
            if ($username !== '' && str_contains($question, $username)) {
                return $t;
            }
            if ($first !== '' && mb_strlen($first) >= 3 && mb_stripos($question, $first) !== false) {
                return $t;
            }
            if ($last !== '' && mb_strlen($last) >= 3 && mb_stripos($question, $last) !== false) {
                return $t;
            }
        }

        return null;
    }

    private function advisedGroups(int $teacherId, bool $includeRoster = false): array
    {
        if (! Schema::hasTable('student_group_advisors') || ! Schema::hasTable('student_groups')) {
            return [];
        }

        return DB::table('student_group_advisors as a')
            ->join('student_groups as g', 'g.id', '=', 'a.student_group_id')
            ->leftJoin('departments as d', 'd.id', '=', 'g.department_id')
            ->where('a.teacher_id', $teacherId)
            ->where('g.is_active', 1)
            ->get(['g.id', 'g.group_code', 'd.name_th as department_name'])
            ->map(function ($g) use ($includeRoster) {
                $studentsQ = Schema::hasTable('students')
                    ? DB::table('students')->where('student_group_id', $g->id)->where('is_active', 1)->where('status', 'studying')->orderBy('student_code')
                    : null;
                $entry = [
                    'id' => (int) $g->id,
                    'group_code' => $g->group_code,
                    'department' => $g->department_name,
                    'student_count' => $studentsQ ? (clone $studentsQ)->count() : 0,
                ];
                if ($includeRoster && $studentsQ) {
                    $entry['students'] = $studentsQ->limit(40)->get(['student_code', 'prefix', 'first_name', 'last_name'])
                        ->map(fn ($s) => $s->student_code . ' ' . trim(($s->prefix ?? '') . ($s->first_name ?? '') . ' ' . ($s->last_name ?? '')))
                        ->all();
                }
                return $entry;
            })
            ->all();
    }

    private function teacherSchedules(int $teacherId, int $termId): array
    {
        $days = [1 => 'จันทร์', 2 => 'อังคาร', 3 => 'พุธ', 4 => 'พฤหัสบดี', 5 => 'ศุกร์', 6 => 'เสาร์', 7 => 'อาทิตย์'];

        return DB::table('class_schedules as cs')
            ->join('subjects as sub', 'sub.id', '=', 'cs.subject_id')
            ->join('class_schedule_student_groups as csg', 'csg.class_schedule_id', '=', 'cs.id')
            ->join('student_groups as g', 'g.id', '=', 'csg.student_group_id')
            ->where('cs.academic_term_id', $termId)
            ->where('cs.teacher_id', $teacherId)
            ->where('cs.is_active', 1)
            ->where('cs.status', 'active')
            ->orderBy('cs.day_of_week')
            ->orderBy('cs.period_start')
            ->get([
                'cs.day_of_week',
                'cs.period_start',
                'cs.period_end',
                'cs.room',
                'sub.subject_code',
                'sub.name_th as subject_name',
                'g.id as group_id',
                'g.group_code',
            ])
            ->map(fn ($r) => [
                'day_of_week' => (int) $r->day_of_week,
                'day_name' => $days[(int) $r->day_of_week] ?? (string) $r->day_of_week,
                'periods' => $r->period_start . '-' . $r->period_end,
                'room' => $r->room,
                'subject_code' => $r->subject_code,
                'subject_name' => $r->subject_name,
                'group_id' => (int) $r->group_id,
                'group_code' => $r->group_code,
            ])
            ->all();
    }

    private function institutionScheduleSummary(int $termId): array
    {
        return DB::table('class_schedules as cs')
            ->join('teachers as t', 't.id', '=', 'cs.teacher_id')
            ->where('cs.academic_term_id', $termId)
            ->where('cs.is_active', 1)
            ->where('cs.status', 'active')
            ->select('t.prefix', 't.first_name', 't.last_name')
            ->selectRaw('COUNT(*) as class_count')
            ->groupBy('t.id', 't.prefix', 't.first_name', 't.last_name')
            ->orderByDesc('class_count')
            ->limit(20)
            ->get()
            ->map(fn ($r) => [
                'teacher' => trim(($r->prefix ?? '') . ($r->first_name ?? '') . ' ' . ($r->last_name ?? '')),
                'scheduled_classes_per_week' => (int) $r->class_count,
            ])
            ->all();
    }

    private function attendanceRiskDetail($term, Carbon $day, ?array $groupIds, array $advisedGroupIds, ?int $teacherId): array
    {
        $q = $this->attendanceQuery->records($term, $day)
            ->join('subjects as sub', 'sub.id', '=', 's.subject_id');

        if ($groupIds !== null) {
            if (empty($groupIds)) {
                return ['threshold' => 3, 'high_risk_students' => [], 'watchlist_students' => []];
            }
            $q->whereIn('g.id', $groupIds);
        }

        if ($teacherId !== null && ! empty($advisedGroupIds)) {
            $q->where(function ($b) use ($advisedGroupIds, $teacherId) {
                $b->whereIn('g.id', $advisedGroupIds)->orWhere('s.teacher_id', $teacherId);
            });
        } elseif ($teacherId !== null) {
            $q->where('s.teacher_id', $teacherId);
        }

        $scoreSql = $this->calc->absenceScoreSumSql('r.attendance_status');
        $rows = $q->select(
                'st.id as student_id',
                'st.student_code',
                'st.prefix',
                'st.first_name',
                'st.last_name',
                'g.id as group_id',
                'g.group_code',
                'sub.subject_code',
                'sub.name_th as subject_name'
            )
            ->selectRaw($scoreSql . ' as absence_score')
            ->selectRaw("SUM(CASE WHEN r.attendance_status = 'absent' THEN 1 ELSE 0 END) as absent_count")
            ->selectRaw("SUM(CASE WHEN r.attendance_status = 'late' THEN 1 ELSE 0 END) as late_count")
            ->selectRaw("SUM(CASE WHEN r.attendance_status = 'personal_leave' THEN 1 ELSE 0 END) as personal_leave_count")
            ->selectRaw("SUM(CASE WHEN r.attendance_status = 'sick_leave' THEN 1 ELSE 0 END) as sick_leave_count")
            ->groupBy('st.id', 'st.student_code', 'st.prefix', 'st.first_name', 'st.last_name', 'g.id', 'g.group_code', 'sub.subject_code', 'sub.name_th')
            ->havingRaw($scoreSql . ' >= 2')
            ->orderByDesc('absence_score')
            ->limit(60)
            ->get();

        $highRisk = [];
        $watchlist = [];
        foreach ($rows as $r) {
            $score = round((float) $r->absence_score, 2);
            $sid = (int) $r->student_id;
            $isAdvised = in_array((int) $r->group_id, $advisedGroupIds, true);
            $subjectEntry = [
                'subject' => $r->subject_code . ' ' . $r->subject_name,
                'absence_score' => $score,
                'absent' => (int) $r->absent_count,
                'late' => (int) $r->late_count,
                'personal_leave' => (int) $r->personal_leave_count,
                'sick_leave' => (int) $r->sick_leave_count,
            ];

            if ($score >= 3.0) {
                if (! isset($highRisk[$sid])) {
                    $highRisk[$sid] = [
                        'student_code' => $r->student_code,
                        'name' => trim(($r->prefix ?? '') . ($r->first_name ?? '') . ' ' . ($r->last_name ?? '')),
                        'group_code' => $r->group_code,
                        'is_advised_group' => $isAdvised,
                        'max_score' => $score,
                        'subjects' => [],
                    ];
                }
                $highRisk[$sid]['max_score'] = max($highRisk[$sid]['max_score'], $score);
                $highRisk[$sid]['subjects'][] = $subjectEntry;
            } elseif (! isset($highRisk[$sid])) {
                if (! isset($watchlist[$sid])) {
                    $watchlist[$sid] = [
                        'student_code' => $r->student_code,
                        'name' => trim(($r->prefix ?? '') . ($r->first_name ?? '') . ' ' . ($r->last_name ?? '')),
                        'group_code' => $r->group_code,
                        'is_advised_group' => $isAdvised,
                        'max_score' => $score,
                        'subjects' => [],
                    ];
                }
                $watchlist[$sid]['subjects'][] = $subjectEntry;
            }
        }

        foreach (array_keys($highRisk) as $sid) {
            unset($watchlist[$sid]);
        }

        return [
            'threshold' => 3,
            'high_risk_students' => array_slice(array_values($highRisk), 0, 15),
            'watchlist_students' => array_slice(array_values($watchlist), 0, 10),
        ];
    }

    private function morningAssemblySummary($term, Carbon $day, ?array $groupIds): array
    {
        $q = DB::table('morning_assembly_records as r')
            ->join('morning_assembly_sessions as s', 's.id', '=', 'r.morning_assembly_session_id')
            ->join('students as st', 'st.id', '=', 'r.student_id')
            ->join('student_groups as g', 'g.id', '=', 's.student_group_id')
            ->where('s.academic_term_id', $term->id)
            ->where('s.status', '!=', 'cancelled')
            ->whereBetween('s.session_date', [$term->start_date->toDateString(), min($day->toDateString(), $term->end_date->toDateString())]);

        if ($groupIds !== null) {
            if (empty($groupIds)) {
                return ['groups' => [], 'low_attendance_students' => []];
            }
            $q->whereIn('g.id', $groupIds);
        }

        $rows = $q->select('st.student_code', 'st.prefix', 'st.first_name', 'st.last_name', 'g.group_code')
            ->selectRaw("COUNT(*) as total_days")
            ->selectRaw("SUM(CASE WHEN r.status IN ('present','late') THEN 1 ELSE 0 END) as attended_days")
            ->selectRaw("SUM(CASE WHEN r.status = 'absent' THEN 1 ELSE 0 END) as absent_days")
            ->selectRaw("SUM(CASE WHEN r.status = 'late' THEN 1 ELSE 0 END) as late_days")
            ->groupBy('st.student_code', 'st.prefix', 'st.first_name', 'st.last_name', 'g.group_code')
            ->get();

        $groups = [];
        $low = [];
        foreach ($rows as $r) {
            $total = (int) $r->total_days;
            $pct = $total > 0 ? round(((int) $r->attended_days / $total) * 100, 1) : 0.0;
            $groups[$r->group_code] = ($groups[$r->group_code] ?? 0) + 1;
            if ($pct < 80.0) {
                $low[] = [
                    'student_code' => $r->student_code,
                    'name' => trim(($r->prefix ?? '') . ($r->first_name ?? '') . ' ' . ($r->last_name ?? '')),
                    'group_code' => $r->group_code,
                    'attendance_percent' => $pct,
                    'absent_days' => (int) $r->absent_days,
                    'late_days' => (int) $r->late_days,
                    'total_days' => $total,
                ];
            }
        }

        usort($low, fn ($a, $b) => $a['attendance_percent'] <=> $b['attendance_percent']);

        return [
            'groups' => array_keys($groups),
            'low_attendance_students' => array_slice($low, 0, 12),
        ];
    }

    private function supervisionSummary(int $termId, ?int $teacherId, ?int $userId, bool $institutionOverview = false): array
    {
        $cycles = DB::table('teaching_supervision_cycles')
            ->where('academic_term_id', $termId)
            ->get(['id', 'name', 'status', 'submission_end_date', 'evaluation_end_date'])
            ->map(fn ($c) => (array) $c)
            ->all();

        $asSupervisee = [];
        $asEvaluator = [];
        $allAssignments = [];

        if ($teacherId !== null) {
            $subs = DB::table('teaching_supervision_assignments as a')
                ->join('teaching_supervision_cycles as c', 'c.id', '=', 'a.cycle_id')
                ->leftJoin('teaching_supervision_submissions as s', 's.assignment_id', '=', 'a.id')
                ->leftJoin('class_schedules as cs', 'cs.id', '=', 's.class_schedule_id')
                ->leftJoin('subjects as sub', 'sub.id', '=', 'cs.subject_id')
                ->where('c.academic_term_id', $termId)
                ->where('a.teacher_id', $teacherId)
                ->get([
                    'c.name as cycle_name',
                    's.id as submission_id',
                    's.lesson_unit_no',
                    's.lesson_unit_title',
                    's.status as submission_status',
                    'sub.subject_code',
                    'sub.name_th as subject_name',
                ]);

            foreach ($subs as $sub) {
                $evals = $sub->submission_id
                    ? DB::table('teaching_supervision_evaluations as e')
                        ->where('e.submission_id', $sub->submission_id)
                        ->get(['e.id', 'e.evaluator_name_snapshot', 'e.evaluator_role_snapshot', 'e.status', 'e.suggestion'])
                        ->map(function ($e) {
                            $avg = DB::table('teaching_supervision_evaluation_scores')->where('evaluation_id', $e->id)->avg('score');
                            return [
                                'evaluator' => $e->evaluator_name_snapshot,
                                'role' => $e->evaluator_role_snapshot,
                                'status' => $e->status,
                                'avg_score' => $avg !== null ? round((float) $avg, 2) : null,
                                'suggestion' => $e->suggestion,
                            ];
                        })->all()
                    : [];

                $asSupervisee[] = [
                    'cycle' => $sub->cycle_name,
                    'subject' => trim(($sub->subject_code ?? '') . ' ' . ($sub->subject_name ?? '')),
                    'unit' => trim(($sub->lesson_unit_no ?? '') . ' ' . ($sub->lesson_unit_title ?? '')),
                    'status' => $sub->submission_status,
                    'evaluations' => $evals,
                ];
            }
        }

        if ($userId !== null) {
            $asEvaluator = DB::table('teaching_supervision_team_members as tm')
                ->join('teaching_supervision_evaluations as e', 'e.team_member_id', '=', 'tm.id')
                ->join('teaching_supervision_submissions as s', 's.id', '=', 'e.submission_id')
                ->join('teaching_supervision_assignments as a', 'a.id', '=', 's.assignment_id')
                ->join('teachers as t', 't.id', '=', 'a.teacher_id')
                ->where('tm.user_id', $userId)
                ->where('tm.is_active', 1)
                ->get(['t.prefix', 't.first_name', 't.last_name', 's.lesson_unit_title', 'e.status'])
                ->map(fn ($r) => [
                    'supervisee' => trim(($r->prefix ?? '') . ($r->first_name ?? '') . ' ' . ($r->last_name ?? '')),
                    'lesson_unit' => $r->lesson_unit_title,
                    'evaluation_status' => $r->status,
                ])
                ->all();
        }

        if ($institutionOverview) {
            $allAssignments = DB::table('teaching_supervision_assignments as a')
                ->join('teaching_supervision_cycles as c', 'c.id', '=', 'a.cycle_id')
                ->join('teachers as t', 't.id', '=', 'a.teacher_id')
                ->leftJoin('teaching_supervision_submissions as s', 's.assignment_id', '=', 'a.id')
                ->where('c.academic_term_id', $termId)
                ->get(['t.prefix', 't.first_name', 't.last_name', 's.lesson_unit_title', 's.status as submission_status'])
                ->map(fn ($r) => [
                    'teacher' => trim(($r->prefix ?? '') . ($r->first_name ?? '') . ' ' . ($r->last_name ?? '')),
                    'lesson_unit' => $r->lesson_unit_title,
                    'status' => $r->submission_status ?: 'not_submitted',
                ])
                ->all();
        }

        return [
            'cycles' => $cycles,
            'as_supervisee' => $asSupervisee,
            'as_evaluator' => $asEvaluator,
            'institution_assignments' => $allAssignments,
        ];
    }

    private function buildFallbackText(array $evidence): string
    {
        $lines = [];
        if (! empty($evidence['teachers_directory']['by_department'])) {
            $deptLabel = $evidence['teachers_directory']['filtered_department'];
            $lines[] = ($deptLabel ? "รายชื่ออาจารย์แผนก{$deptLabel}" : 'รายชื่ออาจารย์ในระบบ') . ' (' . $evidence['teachers_directory']['total_teachers'] . ' คน):';
            foreach ($evidence['teachers_directory']['by_department'] as $dName => $teachers) {
                $lines[] = "• แผนก{$dName}: " . implode(', ', array_column($teachers, 'name'));
            }
        }
        if (! empty($evidence['executives_directory'])) {
            $lines[] = 'รายชื่อผู้บริหารวิทยาลัย:';
            foreach ($evidence['executives_directory'] as $ex) {
                $lines[] = '- ' . $ex['name'] . ($ex['position'] ? ' (' . $ex['position'] . ')' : '') . ($ex['division'] ? ' · ' . $ex['division'] : '');
            }
        }
        if (! empty($evidence['teacher']['name'])) {
            $lines[] = 'ข้อมูลของ ' . $evidence['teacher']['name'] . ($evidence['teacher']['department'] ? ' (' . $evidence['teacher']['department'] . ')' : '');
        }
        if (! empty($evidence['attendance_risk']['high_risk_students'])) {
            $lines[] = 'นักเรียนกลุ่มเสี่ยงสูง (คะแนนขาดสะสม >= 3):';
            foreach ($evidence['attendance_risk']['high_risk_students'] as $st) {
                $subs = implode(', ', array_map(fn ($s) => $s['subject'] . ' (' . $s['absence_score'] . ')', $st['subjects']));
                $lines[] = '- ' . $st['student_code'] . ' ' . $st['name'] . ' กลุ่ม ' . $st['group_code'] . ' · ' . $subs;
            }
        }
        if (! empty($evidence['weekly_schedules'])) {
            $lines[] = 'ตารางสอน (' . count($evidence['weekly_schedules']) . ' คาบ/สัปดาห์):';
            foreach ($evidence['weekly_schedules'] as $sc) {
                $lines[] = '- วัน' . $sc['day_name'] . ' คาบ ' . $sc['periods'] . ' · ' . $sc['subject_code'] . ' ' . $sc['subject_name'] . ' กลุ่ม ' . $sc['group_code'] . ' ห้อง ' . $sc['room'];
            }
        }
        if (! empty($evidence['morning_assembly']['low_attendance_students'])) {
            $lines[] = 'นักเรียนที่เข้าแถวตอนเช้าต่ำกว่า 80%:';
            foreach (array_slice($evidence['morning_assembly']['low_attendance_students'], 0, 5) as $st) {
                $lines[] = '- ' . $st['student_code'] . ' ' . $st['name'] . ' กลุ่ม ' . $st['group_code'] . ' (' . $st['attendance_percent'] . '%, ขาด ' . $st['absent_days'] . ' วัน)';
            }
        }
        if (! empty($evidence['teaching_supervision']['as_supervisee'])) {
            $lines[] = 'ผลการนิเทศการสอน:';
            foreach ($evidence['teaching_supervision']['as_supervisee'] as $sp) {
                $lines[] = '- ' . $sp['subject'] . ' (' . $sp['unit'] . ') สถานะ: ' . $sp['status'];
            }
        }
        if (! empty($evidence['college_overview']['totals']) && empty($lines)) {
            $t = $evidence['college_overview']['totals'];
            $lines[] = "ภาพรวมวิทยาลัย: แผนกวิชา {$t['departments']} แผนก · สาขาวิชา {$t['programs']} สาขา · รายวิชา {$t['subjects']} วิชา · ครูผู้สอน {$t['teachers']} คน · นักเรียน {$t['students']} คน ({$t['student_groups']} กลุ่ม)";
        }

        return empty($lines)
            ? 'ยังไม่พบข้อมูลที่ตรงกับคำถามในระบบ'
            : implode("\n", $lines);
    }
}
