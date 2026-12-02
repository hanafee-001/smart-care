<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\ClassSchedule;
use App\Models\StudentGroup;
use App\Models\Subject;
use App\Services\ScheduleImport\SchedulePdfImportPlanner;
use App\Services\ScheduleImport\SchedulePdfTextParser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * หมายเหตุ: Frontend อ่าน PDF ด้วย PDF.js แล้วส่ง text + ไฟล์ PDF เพื่อยืนยันชนิดไฟล์
 * ฐานข้อมูลจะถูกตรวจสอบจาก Server ใหม่ทุกครั้งก่อน commit
 */
class TeacherSchedulePdfImportController extends Controller
{
    private const PREVIEW_TTL = 20; // นาที

    public function preview(Request $request, SchedulePdfTextParser $parser, SchedulePdfImportPlanner $planner)
    {
        $teacher = $this->teacher($request);
        $data = $request->validate([
            'academic_term_id' => ['required', 'integer', 'exists:academic_terms,id'],
            'pdf' => ['required', 'file', 'mimetypes:application/pdf', 'max:5120'],
            'extracted_text' => ['required', 'string', 'max:300000'],
        ]);
        try {
            $parsed = $parser->parse($data['extracted_text']);
        } catch (\InvalidArgumentException $e) {
            throw ValidationException::withMessages(['pdf' => $e->getMessage()]);
        }
        $term = AcademicTerm::query()->with('academicYear')->findOrFail($data['academic_term_id']);
        $this->ensureTermMatch($parsed, $term);
        $canCreate = $request->user()->can('teacher-class-schedules.import-subjects');
        $plan = $planner->analyze($parsed, $term->id, $teacher, $canCreate);

        $token = Str::random(48);
        Cache::put($this->key($token), [
            'teacher_id' => $teacher->id,
            'user_id' => $request->user()->id,
            'academic_term_id' => $term->id,
            'parsed' => $parsed,
        ], now()->addMinutes(self::PREVIEW_TTL));

        return response()->json([
            'token' => $token,
            'expires_in_minutes' => self::PREVIEW_TTL,
            'academic_term_id' => $term->id,
            'pdf_header' => [
                'term' => $parsed['term'],
                'academic_year_be' => $parsed['academic_year_be'],
            ],
            'plan' => $plan,
            'activities' => $parsed['activities'],
            'warnings' => $parsed['warnings'],
            'can_create_subjects' => $canCreate,
        ]);
    }

    public function commit(Request $request, SchedulePdfImportPlanner $planner)
    {
        $teacher = $this->teacher($request);
        $data = $request->validate([
            'token' => ['required', 'string', 'size:48'],
            'selected_keys' => ['required', 'array', 'min:1', 'max:300'],
            'selected_keys.*' => ['required', 'string', 'max:100', 'distinct'],
            'new_subject_types' => ['array'],
            'new_subject_types.*' => [Rule::in(['general', 'vocational', 'core', 'elective'])],
        ]);
        $snapshot = Cache::get($this->key($data['token']));
        if (
            !$snapshot || (int) $snapshot['teacher_id'] !== (int) $teacher->id ||
            (int) $snapshot['user_id'] !== (int) $request->user()->id
        ) {
            throw ValidationException::withMessages(['token' => 'รายการตรวจสอบหมดอายุหรือไม่ใช่ของบัญชีนี้ กรุณาอัปโหลดอีกครั้ง']);
        }
        $parsed = $snapshot['parsed'];
        $termId = (int) $snapshot['academic_term_id'];
        $term = AcademicTerm::query()->with('academicYear')->findOrFail($termId);
        $this->ensureTermMatch($parsed, $term);

        $canCreate = $request->user()->can('teacher-class-schedules.import-subjects');
        $selected = array_values(array_unique($data['selected_keys']));
        $sourceRows = collect($parsed['schedules'])->keyBy(fn($row) => $planner->keyFor($row));
        foreach ($selected as $key) {
            if (!$sourceRows->has($key)) {
                throw ValidationException::withMessages(['selected_keys' => 'พบรายการที่ไม่อยู่ในผลวิเคราะห์ PDF']);
            }
        }
        if (count($parsed['warnings']) > 0) {
            throw ValidationException::withMessages(['pdf' => 'PDF มีรายการที่อ่านไม่สมบูรณ์ ต้องตรวจสอบก่อนนำเข้า']);
        }

        $result = DB::transaction(function () use ($request, $teacher, $parsed, $termId, $selected, $sourceRows, $canCreate, $data, $planner) {
            // Lock scope ของครู (กันคำขอนำเข้าซ้อนกันของครูคนเดียว)
            \App\Models\Teacher::query()->whereKey($teacher->id)->lockForUpdate()->firstOrFail();
            $plan = $planner->analyze($parsed, $termId, $teacher, $canCreate);
            $planned = collect($plan['schedules'])->keyBy('key');
            foreach ($selected as $key) {
                if (!in_array($planned[$key]['status'], ['ready', 'create_subject'], true)) {
                    throw ValidationException::withMessages([
                        'selected_keys' => 'ตารางสอนเปลี่ยนไประหว่างตรวจสอบ หรือมีรายการที่ไม่พร้อมนำเข้า กรุณาตรวจสอบอีกครั้ง',
                    ]);
                }
            }

            $createdSubjects = [];
            $newSubjectDefinitions = collect($parsed['subjects'])->keyBy('code');
            foreach ($selected as $key) {
                $row = $sourceRows[$key];
                $code = $row['subject_code'];
                if (Subject::query()->where('subject_code', $code)->exists()) continue;
                if (!$canCreate) {
                    throw ValidationException::withMessages(['new_subject_types' => 'ไม่มีสิทธิ์สร้างรายวิชาใหม่']);
                }
                $definition = $newSubjectDefinitions->get($code);
                if (
                    !$definition || $definition['theory_hours'] === null ||
                    $definition['practice_hours'] === null || $definition['credit'] === null
                ) {
                    throw ValidationException::withMessages(['pdf' => 'ไม่พบข้อมูล ท-ป-น ของรายวิชาใหม่ ' . $code]);
                }
                $type = $data['new_subject_types'][$code] ?? null;
                if (!$type) {
                    throw ValidationException::withMessages(['new_subject_types' => 'กรุณาระบุประเภทรายวิชาใหม่ ' . $code]);
                }
                // หากกลุ่มเรียนเป็นระดับเดียวกัน ให้ผูกระดับจากกลุ่ม มิฉะนั้นเป็น null
                $groupLevels = StudentGroup::query()->whereIn('group_code', $row['group_codes'])
                    ->where('is_active', true)->where('status', 'studying')
                    ->pluck('education_level_id')->unique()->values();
                $levelId = $groupLevels->count() === 1 ? $groupLevels->first() : null;
                $subject = Subject::create([
                    'department_id' => $teacher->department_id,
                    'education_level_id' => $levelId,
                    'subject_code' => $code,
                    'name_th' => $definition['name'],
                    'theory_hours' => $definition['theory_hours'],
                    'practice_hours' => $definition['practice_hours'],
                    'credit' => $definition['credit'],
                    'subject_type' => $type,
                    'is_general' => $type === 'general',
                    'allow_cross_department' => false,
                    'status' => 'active',
                ]);
                $createdSubjects[$code] = $subject->id;
            }

            // ตรวจใหม่หลังสร้างรายวิชาด้วย เพื่อให้ DB เป็นแหล่งความจริงเพียงแห่งเดียว
            $rechecked = collect($planner->analyze($parsed, $termId, $teacher, true)['schedules'])->keyBy('key');
            $created = 0;
            foreach ($selected as $key) {
                $row = $rechecked[$key];
                if ($row['status'] !== 'ready') {
                    throw ValidationException::withMessages(['selected_keys' => 'ข้อมูลเปลี่ยนแปลง กรุณาเริ่มตรวจสอบใหม่']);
                }
                $schedule = ClassSchedule::create([
                    'academic_term_id' => $termId,
                    'subject_id' => $row['subject_id'],
                    'teacher_id' => $teacher->id,
                    'day_of_week' => $row['day_of_week'],
                    'period_start' => $row['period_start'],
                    'period_end' => $row['period_end'],
                    'room' => $row['room'],
                    'status' => 'active',
                    'is_active' => true,
                ]);
                $schedule->studentGroups()->sync($row['student_group_ids']);
                $created++;
            }
            return ['created_schedules' => $created, 'created_subject_codes' => array_keys($createdSubjects)];
        }, 3);
        Cache::forget($this->key($data['token']));
        return response()->json(['message' => 'นำเข้าตารางสอนเรียบร้อยแล้ว', 'result' => $result]);
    }

    private function ensureTermMatch(array $parsed, AcademicTerm $term): void
    {
        $year = (int) ($term->academicYear?->name_th ?? 0);
        if (
            !$parsed['term'] || !$parsed['academic_year_be'] ||
            (int) $term->term !== $parsed['term'] || $year !== $parsed['academic_year_be']
        ) {
            throw ValidationException::withMessages(['academic_term_id' => 'ภาคเรียน/ปีการศึกษาใน PDF ไม่ตรงกับภาคเรียนที่เลือก หรืออ่านข้อมูลไม่ครบ']);
        }
    }

    private function key(string $token): string
    {
        return 'smartcare:schedule-pdf-preview:' . $token;
    }

    private function teacher(Request $request)
    {
        $teacher = $request->user()?->teacher;
        abort_unless($teacher, 403, 'ไม่พบข้อมูลครูของบัญชีนี้');
        abort_unless($teacher->department_id, 422, 'ข้อมูลครูยังไม่ได้ระบุแผนกวิชา');
        return $teacher;
    }
}
