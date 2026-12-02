<?php

namespace App\Console\Commands;

use App\Support\Robot\RobotDatabaseSafety as Safety;
use App\Support\Robot\RobotIdentityMasker;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Throwable;

class VerifySmartCareRobotDatabase extends Command
{
    protected $signature = 'smartcare:robot-verify {--quick : ข้ามการตรวจ FK ละเอียด และ Check Digit ทุกแถว}';
    protected $description = 'Verify Smart Care Robot Prepare V2 without exposing personal records';

    public function handle(): int
    {
        try {
            Safety::assertLocalEnvironment();
            $snapshot = Safety::assertSchemaExact();
            $issues = [];
            $marker = [];
            if (!File::exists(Safety::markerPath())) {
                $issues[] = 'ยังไม่มี prepared.json';
            } else {
                $marker = json_decode(File::get(Safety::markerPath()), true) ?: [];
                if (($marker['version'] ?? null) !== 2 || ($marker['database'] ?? '') !== 'smart_care_robot_db') {
                    $issues[] = 'Marker ไม่ใช่ Prepare V2 หรือไม่ตรงฐานข้อมูล';
                }
            }
            $db = DB::connection('mysql');
            $counts = Safety::rowCounts(Safety::CLEAR_TABLES);
            foreach ($counts as $table => $count) {
                if ($count !== 0) {
                    $issues[] = "{$table} ยังมี {$count} แถว";
                }
            }
            $n = $db->table('users')->whereNotNull('email')->count();
            if ($n > 0) {
                $issues[] = "users.email ต้องเป็น NULL แต่ยังพบ {$n} รายการ";
            }
            if ($db->table('users')->whereNull('username')->orWhere('username', '')->exists()) {
                $issues[] = 'พบบัญชีที่ไม่มี username';
            }
            if ($db->table('notification_rules')->where('is_enabled', 1)->exists() || $db->table('notification_types')->where('is_push_enabled', 1)->exists()) {
                $issues[] = 'ระบบ Notification ยังเปิดใช้งาน';
            }
            $validSurnames = RobotIdentityMasker::SURNAMES;
            if ($db->table('students')->whereNotIn('last_name', $validSurnames)->exists()) {
                $issues[] = 'ยังมีนักเรียนที่นามสกุลไม่ใช่ชุดจำลอง 20 นามสกุล';
            }
            if ($db->table('guardians')->whereNotIn('last_name', $validSurnames)->exists()) {
                $issues[] = 'ยังมีผู้ปกครองที่นามสกุลไม่ใช่ชุดจำลอง 20 นามสกุล';
            }
            $guardianMismatch = $db->table('guardian_student as gs')
                ->join('guardians as g', 'gs.guardian_id', '=', 'g.id')
                ->join('students as s', 'gs.student_id', '=', 's.id')
                ->whereColumn('g.last_name', '<>', 's.last_name')
                ->count();
            if ($guardianMismatch > 0) {
                $issues[] = 'นามสกุลผู้ปกครอง–นักเรียนไม่ตรงกัน '.$guardianMismatch.' ความสัมพันธ์';
            }

            if (!$this->option('quick')) {
                foreach (['teachers', 'executives', 'students', 'guardians'] as $table) {
                    $db->table($table)->whereNotNull('citizen_id')->select('id', 'citizen_id')
                        ->orderBy('id')->chunk(500, function ($rows) use (&$issues, $table) {
                            foreach ($rows as $r) {
                                if (!RobotIdentityMasker::validCitizenId((string) $r->citizen_id)) {
                                    $issues[] = "เลขบัตรจำลองไม่ผ่าน Check Digit ใน {$table} แถว id={$r->id}";
                                    if (count($issues) > 30) {
                                        return false;
                                    }
                                }
                            }
                            return true;
                        });
                }
                foreach (Safety::checkOrphans($snapshot) as $orphan) {
                    $issues[] = 'Foreign Key orphan: '.$orphan;
                }
            }

            // Password check only for up to 10 teacher accounts. Never print IDs/numbers/passwords.
            $examples = $db->table('teachers as t')->join('users as u', 't.user_id', '=', 'u.id')
                ->whereNotNull('t.phone')->whereNotNull('t.citizen_id')
                ->select('t.phone', 't.citizen_id', 'u.username', 'u.password')
                ->orderBy('t.id')->limit(10)->get();
            foreach ($examples as $person) {
                if ($person->username !== $person->citizen_id || !Hash::check(preg_replace('/[^0-9]/', '', (string) $person->phone), $person->password)) {
                    $issues[] = 'ตัวอย่างบัญชีครูไม่ตรงกับเลขบัตร/เบอร์โทรที่ปรับแล้ว';
                    break;
                }
            }
            if (!empty($marker['scrub_extra'])) {
                foreach (['teachers', 'executives', 'students', 'guardians'] as $table) {
                    if ($db->table($table)->whereNotNull('email')->exists()) {
                        $issues[] = "{$table}.email ยังมีค่าแม้เปิด --scrub-extra";
                    }
                }
            }

            $this->info('Smart Care Robot Prepare V2 verification');
            $this->line('Clear tables: '.count(Safety::CLEAR_TABLES).' / remaining rows: '.array_sum($counts));
            $this->line('Student surname pool: '.count($validSurnames).' / linked surname mismatches: '.$guardianMismatch);
            $this->line('Extra privacy scrub: '.(!empty($marker['scrub_extra']) ? 'YES' : 'NO'));
            if ($issues) {
                foreach ($issues as $issue) {
                    $this->error('FAIL: '.$issue);
                }
                return 1;
            }
            $this->info('PASS: structure, targets and sampled linked credentials');
            $this->warn('PASS ไม่ใช่การรับรองว่าเป็นข้อมูลนิรนาม: ชื่อจริง รหัสนักเรียน และเลขบัตร/เบอร์ที่เปลี่ยนบางหลักยังมีความเสี่ยง');
            $this->warn('ต้องตรวจ Email/ที่อยู่/รูป/ไฟล์ uploads/ข้อความที่เหลือและการอนุญาตใช้ข้อมูลจริงก่อนส่งมอบแก่ผู้เรียน');
            return 0;
        } catch (Throwable $e) {
            $this->error('Verify ไม่สำเร็จ: '.$e->getMessage());
            return 1;
        }
    }
}
