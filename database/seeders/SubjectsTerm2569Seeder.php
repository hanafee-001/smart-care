<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\EducationLevel;
use App\Models\Subject;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * นำเข้ารายวิชาภาคเรียน 2/2569 แบบเพิ่มเฉพาะรหัสที่ยังไม่มี
 *
 * - นำเข้าจาก JSON ที่จัดเตรียมจากไฟล์ Excel
 * - เก็บรหัสวิชาและ ท/ป/น จากข้อมูลต้นทาง
 * - รหัสที่มีอยู่แล้ว: ข้าม ไม่เขียนทับ ไม่เปลี่ยน subjects.id
 * - department/type เป็นข้อมูลชั่วคราว รอตรวจ PDF หลักสูตร สอศ.
 * - ไม่มีการเก็บ "ชม." เพราะคำนวณจาก theory_hours + practice_hours ได้
 */
class SubjectsTerm2569Seeder extends Seeder
{
    public function run(): void
    {
        $file = database_path('seeders/data/subjects_term_2_2569.json');

        if (! is_file($file)) {
            throw new RuntimeException("ไม่พบไฟล์ข้อมูลนำเข้า: {$file}");
        }

        $rows = json_decode(
            file_get_contents($file),
            true,
            512,
            JSON_THROW_ON_ERROR
        );

        if (! is_array($rows) || count($rows) !== 240) {
            throw new RuntimeException('ข้อมูลรายวิชาต้องมี 240 รายการ ก่อนนำเข้า');
        }

        // ตรวจความครบถ้วนและความซ้ำก่อนเริ่มเขียนฐานข้อมูล
        $codes = [];
        $departmentCodes = [];

        foreach ($rows as $index => $row) {
            foreach ([
                'subject_code', 'name_th', 'theory_hours', 'practice_hours',
                'credit', 'department_code', 'education_level', 'subject_type',
            ] as $requiredField) {
                if (! array_key_exists($requiredField, $row) ||
                    $row[$requiredField] === null || $row[$requiredField] === '') {
                    throw new RuntimeException(
                        'ข้อมูลไม่ครบที่รายการ ' . ($index + 1) . ": {$requiredField}"
                    );
                }
            }

            $code = trim((string) $row['subject_code']);
            if (isset($codes[$code])) {
                throw new RuntimeException("รหัสวิชาซ้ำภายในไฟล์: {$code}");
            }
            $codes[$code] = true;
            $departmentCodes[(string) $row['department_code']] = true;
        }

        // ค้นหารหัสแผนกจากฐานข้อมูลจริง ไม่ฝัง department_id
        $departments = Department::query()
            ->whereIn('code', array_keys($departmentCodes))
            ->pluck('id', 'code');

        foreach (array_keys($departmentCodes) as $code) {
            if (! isset($departments[$code])) {
                throw new RuntimeException(
                    "ไม่พบรหัสแผนก {$code} ใน departments; ยังไม่ได้เพิ่มข้อมูลใด"
                );
            }
        }

        // ค้นหาระดับการศึกษาจากชื่อจริง ไม่ฝัง education_level_id
        $levels = EducationLevel::query()->get();
        $levelIds = [
            'ปวช.' => $this->resolveLevelId($levels, 'ปวช.'),
            'ปวส.' => $this->resolveLevelId($levels, 'ปวส.'),
        ];

        $created = 0;
        $skipped = 0;

        DB::transaction(function () use (
            $rows, $departments, $levelIds, &$created, &$skipped
        ): void {
            foreach ($rows as $row) {
                $code = trim((string) $row['subject_code']);

                // บันทึกเฉพาะรายการใหม่ เพื่อรักษารายวิชาที่ใช้งานอยู่แล้ว
                if (Subject::query()->where('subject_code', $code)->exists()) {
                    $skipped++;
                    continue;
                }

                $level = (string) $row['education_level'];
                if (! isset($levelIds[$level])) {
                    throw new RuntimeException("ไม่รู้จักระดับการศึกษา: {$level}");
                }

                Subject::query()->create([
                    'subject_code' => $code,
                    'name_th' => trim((string) $row['name_th']),
                    'department_id' => (int) $departments[(string) $row['department_code']],
                    'education_level_id' => $levelIds[$level],
                    'theory_hours' => (int) $row['theory_hours'],
                    'practice_hours' => (int) $row['practice_hours'],
                    'credit' => $row['credit'],
                    'subject_type' => (string) $row['subject_type'],
                    'is_general' => (bool) $row['is_general'],
                    'allow_cross_department' => (bool) $row['allow_cross_department'],
                    'status' => 'active',
                    'description' => 'นำเข้าจากรายวิชาภาคเรียน 2/2569; '
                        . 'ข้อมูลเบื้องต้น รอตรวจยืนยันตามหลักสูตร สอศ. 2567',
                ]);

                $created++;
            }
        });

        $this->command?->info(
            "SubjectsTerm2569Seeder: เพิ่มใหม่ {$created}, "
            . "มีอยู่แล้ว/ข้าม {$skipped}, รวม " . count($rows) . ' รหัส'
        );
    }

    private function resolveLevelId($levels, string $target): int
    {
        $normalizedTarget = $this->normalizeLevel($target);

        foreach ($levels as $level) {
            $short = $this->normalizeLevel((string) ($level->short_name_th ?? ''));
            if ($short === $normalizedTarget) {
                return (int) $level->id;
            }
        }

        // ใช้ชื่อระดับเต็มเฉพาะกรณีไม่มี short_name_th
        foreach ($levels as $level) {
            $name = (string) ($level->name_th ?? '');
            if ($target === 'ปวส.' &&
                mb_strpos($name, 'ประกาศนียบัตรวิชาชีพชั้นสูง') !== false) {
                return (int) $level->id;
            }
            if ($target === 'ปวช.' &&
                mb_strpos($name, 'ประกาศนียบัตรวิชาชีพ') !== false &&
                mb_strpos($name, 'ชั้นสูง') === false) {
                return (int) $level->id;
            }
        }

        throw new RuntimeException(
            "หาระดับการศึกษา {$target} ในตาราง education_levels ไม่พบ "
            . 'ยังไม่ได้เพิ่มข้อมูลใด'
        );
    }

    private function normalizeLevel(string $value): string
    {
        return preg_replace('/[\s.]+/u', '', $value) ?? $value;
    }
}
