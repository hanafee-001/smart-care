<?php

namespace App\Console\Commands;

use App\Support\Robot\RobotDatabaseSafety as Safety;
use App\Support\Robot\RobotFamilySurnamePlanner;
use App\Support\Robot\RobotIdentityMasker;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use RuntimeException;
use Throwable;

/**
 * Robot DB preparation V2: preserve real first names, fictionalise student/guardian surnames,
 * mask 4 citizen-ID digits incl. checksum and last 3 phone digits; link credentials.
 * For ISOLATED LOCAL copies only. This does NOT anonymise the database.
 */
class PrepareSmartCareRobotDatabase extends Command
{
    protected $signature = 'smartcare:robot-prepare
        {--dry-run : ตรวจแผนและความถูกต้องโดยไม่เขียน DB}
        {--execute : ดำเนินการกับฐานสำเนา}
        {--confirm-database= : ต้องระบุ smart_care_robot_db}
        {--backup-confirmed : ยืนยันสำรองฐาน Local แล้ว}
        {--scrub-extra : เพิ่มการลบ email ที่ตารางบุคคล, ที่อยู่, LINE, รูป/วันเกิด/หมายเหตุของนักเรียน และข้อมูลข้อความอิสระอื่นที่เลือกไว้}';

    protected $description = 'Prepare the copied Smart Care Robot DB: real staff names, synthetic ID/phones, student-family surnames';

    public function handle(): int
    {
        try {
            $execute = (bool) $this->option('execute');
            if ($execute && $this->option('dry-run')) {
                throw new RuntimeException('เลือก --dry-run หรือ --execute อย่างใดอย่างหนึ่ง');
            }
            Safety::assertLocalEnvironment($execute);
            $schema = Safety::assertSchemaExact();
            $order = Safety::deletionOrder($schema);

            if ($execute) {
                if ($this->option('confirm-database') !== 'smart_care_robot_db' || !$this->option('backup-confirmed')) {
                    throw new RuntimeException('ต้องระบุ --confirm-database=smart_care_robot_db และ --backup-confirmed');
                }
                if (config('smartcare_robot_prepare.personal_names_approved') !== true) {
                    throw new RuntimeException('ต้องมีการอนุญาตใช้ข้อมูลชื่อจริงในห้อง Lab และตั้ง SMARTCARE_ROBOT_PERSONAL_NAMES_APPROVED=true');
                }
                if (File::exists(Safety::markerPath())) {
                    throw new RuntimeException('พบ prepared.json เดิม: หาก Import DB ใหม่จริง ให้ย้าย marker เดิมไปเก็บเป็นหลักฐานก่อนรัน (อย่าลบจนกว่าจะยืนยัน Restore)');
                }
            }

            $scrub = (bool) $this->option('scrub-extra');
            $this->info('Smart Care Robot Prepare V2 | smart_care_robot_db | APP_ENV=local');
            $this->warn('ข้อมูลชื่อจริง/รหัสนักเรียน/เลขบัตรที่เปลี่ยนบางหลักยังระบุตัวบุคคลได้: จำกัดสิทธิ์ Lab เท่านั้น');
            $this->warn('Password = เบอร์โทรที่ปรับใหม่ตามคำขอ มีความเสี่ยงเดาได้ ห้ามเผยแพร่ระบบนี้สู่อินเทอร์เน็ต');
            if (!$scrub) {
                $this->warn('ไม่ได้เปิด --scrub-extra: ข้อมูล email ที่ตารางบุคคล, ที่อยู่, รูป และข้อความอื่นจะยังคงอยู่');
            }

            $counts = Safety::rowCounts($order);
            $this->table(['ลำดับ', 'ตาราง DELETE', 'จำนวนแถว'], array_map(
                static function ($i, $name) use ($counts) { return [$i + 1, $name, $counts[$name]]; },
                array_keys($order), $order
            ));

            // Build a complete plan before any write. No original or masked personal values printed.
            $plan = $this->buildPlan();
            $this->table(['ชนิด', 'รายการที่จะปรับ'], [
                ['ครู', count($plan['people']['teachers'])],
                ['ผู้บริหาร', count($plan['people']['executives'])],
                ['นักเรียน', count($plan['people']['students'])],
                ['ผู้ปกครอง', count($plan['people']['guardians'])],
                ['บัญชีผู้ใช้', count($plan['users'])],
                ['ความสัมพันธ์ผู้ปกครอง–นักเรียน', $plan['guardian_links']],
                ['แผนกที่ปรับเบอร์โทร', count($plan['departments'])],
                ['บัญชีไม่พบเบอร์โทรที่เชื่อม', $plan['users_without_phone']],
            ]);
            if ($plan['multiple_owner_users']) {
                $this->warn('มี '.count($plan['multiple_owner_users']).' user_id ที่เชื่อมบุคคลมากกว่า 1 ประเภท: ใช้ลำดับครู > ผู้บริหาร > ผู้ปกครอง > นักเรียน');
            }

            if (!$execute) {
                $this->info('DRY RUN ผ่าน: ไม่มีคำสั่งเขียนข้อมูล (ค่าที่สุ่มระหว่าง Dry Run ไม่ถูกบันทึก)');
                return 0;
            }

            // Final safety check immediately before write.
            Safety::assertLocalEnvironment(true);
            Safety::assertSchemaExact();
            DB::connection('mysql')->transaction(function () use ($order, $plan, $scrub): void {
                $db = DB::connection('mysql');

                // Self-referential FK: break links before DELETE, with FK checks still ON.
                $db->table('notification_messages')->update(['parent_message_id' => null]);
                foreach ($order as $table) {
                    $db->table($table)->delete();
                }

                // Keep all PKs and person user_id FK values unchanged. IDs are generated
                // away from every existing original, preventing unique-index conflicts.
                foreach (['teachers', 'executives', 'students', 'guardians'] as $table) {
                    foreach ($plan['people'][$table] as $id => $person) {
                        $fields = [
                            'citizen_id' => $person['new_citizen'],
                            'phone' => $person['new_phone'],
                        ];
                        if ($table === 'students' || $table === 'guardians') {
                            $fields['last_name'] = $person['new_surname'];
                        }
                        if ($scrub) {
                            $fields['email'] = null;
                            if ($table === 'students') {
                                $fields += [
                                    'birth_date' => null, 'address' => null, 'photo' => null,
                                    'description' => null,
                                ];
                            }
                            if ($table === 'guardians') {
                                $fields += ['line_id' => null, 'address' => null];
                            }
                        }
                        $db->table($table)->where('id', $id)->update($fields);
                    }
                }

                // Departments also contain a phone column: change the same last 3 digits.
                foreach ($plan['departments'] as $id => $department) {
                    $fields = ['phone' => $department['new_phone']];
                    if ($scrub) {
                        $fields['email'] = null;
                    }
                    $db->table('departments')->where('id', $id)->update($fields);
                }

                // Every existing account has its password reset. First clear usernames so
                // replacing ID-based logins never temporarily violates UNIQUE constraints.
                $db->table('users')->update([
                    'username' => null,
                    'email' => null,
                    'email_verified_at' => null,
                    'remember_token' => null,
                ]);
                foreach ($plan['users'] as $id => $account) {
                    $db->table('users')->where('id', $id)->update([
                        'username' => $account['username'],
                        'name' => $account['name'],
                        'password' => $account['password'] === null
                            ? $plan['locked_password_hash']
                            : Hash::make($account['password']),
                    ]);
                }

                // Demo must not send operational notification events to actual people.
                $db->table('notification_rules')->update(['is_enabled' => 0]);
                $db->table('notification_types')->update(['is_push_enabled' => 0]);
                if ($scrub) {
                    $db->table('academic_calendar_events')->update(['description' => null, 'created_by' => null]);
                    $db->table('student_groups')->update(['description' => null]);
                }
            }, 1);

            $folder = dirname(Safety::markerPath());
            File::ensureDirectoryExists($folder);
            $marker = [
                'version' => 2,
                'database' => 'smart_care_robot_db',
                'prepared_at' => date(DATE_ATOM),
                'cleared_tables' => $order,
                'rows_deleted_by_table' => $counts,
                'people_counts' => array_map('count', $plan['people']),
                'accounts_updated' => count($plan['users']),
                'accounts_without_linked_phone' => $plan['users_without_phone'],
                'scrub_extra' => $scrub,
                'disclosure' => 'RESTRICTED LAB. NOT ANONYMISED. Student codes/first names retained; 4 digits of citizen IDs, 3 phone digits changed.',
            ];
            if (File::put(Safety::markerPath(), json_encode($marker, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)) === false) {
                throw new RuntimeException('ข้อมูลถูกปรับแล้ว แต่เขียน Marker ไม่สำเร็จ กรุณาตรวจสอบก่อนรันซ้ำ');
            }
            $this->info('PREPARE V2 COMPLETE: commit สำเร็จ');
            $this->warn('บัญชีผู้ใช้ที่มีเบอร์โทร: ใช้ username ตามข้อมูลที่ปรับ และรหัสผ่านเป็นเบอร์ใหม่; บัญชีที่ไม่มีเบอร์จะถูกล็อกด้วยรหัสสุ่ม');
            $this->line('ขั้นต่อไป: php artisan smartcare:robot-verify');
            $this->line('หากต้องการบัญชี admin แยก: php artisan smartcare:robot-create-admin');
            $this->warn('ก่อนให้ผู้เรียนเข้าถึง: ตรวจสิทธิ์ข้อมูลบุคคล, upload/storage, อีเมล/ที่อยู่/รูป/ข้อความจริง และตั้งรหัสผ่านที่ปลอดภัยกว่าบนระบบที่เปิดเครือข่าย');
            return 0;
        } catch (Throwable $e) {
            $this->error('หยุดการทำงาน: '.$e->getMessage());
            return 1;
        }
    }

    /** Build linked changes entirely in memory; no real values are logged. */
    private function buildPlan(): array
    {
        $db = DB::connection('mysql');
        $masker = new RobotIdentityMasker();
        $fieldNames = [
            'teachers' => ['id', 'user_id', 'citizen_id', 'phone', 'prefix', 'first_name', 'last_name'],
            'executives' => ['id', 'user_id', 'citizen_id', 'phone', 'prefix', 'first_name', 'last_name'],
            'students' => ['id', 'user_id', 'citizen_id', 'phone', 'prefix', 'first_name', 'last_name', 'student_code'],
            'guardians' => ['id', 'user_id', 'citizen_id', 'phone', 'name_prefix_id', 'custom_prefix', 'first_name', 'last_name'],
        ];
        $raw = [];
        foreach ($fieldNames as $table => $fields) {
            $raw[$table] = $db->table($table)->select($fields)->orderBy('id')->get()->keyBy('id')->all();
            foreach ($raw[$table] as $row) {
                $masker->registerOriginalCitizenId($row->citizen_id);
            }
        }
        $users = $db->table('users')->select(['id', 'name', 'username'])->orderBy('id')->get()->keyBy('id')->all();
        foreach ($users as $user) {
            if (preg_match('/^[0-9]{13}$/D', (string) $user->username)) {
                $masker->registerOriginalCitizenId($user->username);
            }
        }
        $departments = [];
        foreach ($db->table('departments')->select('id', 'phone')->get() as $department) {
            $departments[(int) $department->id] = [
                'new_phone' => $masker->phone($department->phone),
            ];
        }

        $links = $db->table('guardian_student')->select('student_id', 'guardian_id')->get();
        $surnames = (new RobotFamilySurnamePlanner())->assign(
            array_map('intval', array_keys($raw['students'])),
            array_map('intval', array_keys($raw['guardians'])),
            $links
        );
        $prefixes = $db->table('name_prefixes')->pluck('name_th', 'id')->all();

        $people = [];
        $ownerCandidates = [];
        $priority = ['teachers' => 1, 'executives' => 2, 'guardians' => 3, 'students' => 4];
        foreach ($fieldNames as $table => $unused) {
            $people[$table] = [];
            foreach ($raw[$table] as $row) {
                $id = (int) $row->id;
                $newCitizen = $masker->citizenId($row->citizen_id);
                $newPhone = $masker->phone($row->phone);
                $newSurname = ($table === 'students') ? $surnames['students'][$id]
                    : (($table === 'guardians') ? $surnames['guardians'][$id] : $row->last_name);
                $prefix = ($table === 'guardians')
                    ? (trim((string) $row->custom_prefix) ?: ($prefixes[$row->name_prefix_id] ?? ''))
                    : (string) $row->prefix;
                $people[$table][$id] = [
                    'id' => $id,
                    'user_id' => $row->user_id === null ? null : (int) $row->user_id,
                    'new_citizen' => $newCitizen,
                    'new_phone' => $newPhone,
                    'new_surname' => $newSurname,
                    'name' => trim($prefix.$row->first_name.' '.$newSurname),
                    'student_code' => ($table === 'students') ? (string) $row->student_code : null,
                ];
                if ($row->user_id !== null) {
                    $uid = (int) $row->user_id;
                    if (!isset($users[$uid])) {
                        throw new RuntimeException('พบ user_id ที่ไม่มีใน users ในตาราง '.$table);
                    }
                    $ownerCandidates[$uid][] = [
                        'type' => $table,
                        'id' => $id,
                        'priority' => $priority[$table],
                    ];
                }
            }
        }

        $multiple = [];
        $accounts = [];
        $seenNames = [];
        $noPhone = 0;
        $lockHash = Hash::make(bin2hex(random_bytes(40)));
        foreach ($users as $uid => $row) {
            $uid = (int) $uid;
            $owner = null;
            if (isset($ownerCandidates[$uid])) {
                $candidates = $ownerCandidates[$uid];
                usort($candidates, static fn ($a, $b) => $a['priority'] <=> $b['priority']);
                if (count($candidates) > 1) {
                    $multiple[] = $uid;
                    // One users.id cannot have two distinct citizen-ID/phone login sets.
                    $ids = [];
                    $phones = [];
                    foreach ($candidates as $candidate) {
                        $person = $people[$candidate['type']][$candidate['id']];
                        if ($person['new_citizen'] !== null) {
                            $ids[$person['new_citizen']] = true;
                        }
                        if ($person['new_phone'] !== null) {
                            $phones[preg_replace('/[^0-9]/', '', $person['new_phone'])] = true;
                        }
                    }
                    if (count($ids) > 1 || count($phones) > 1) {
                        throw new RuntimeException('พบ users.id ที่เชื่อมหลายโปรไฟล์แต่เลขบัตร/เบอร์โทรไม่ตรงกัน ต้องจัดการเป็นกรณีพิเศษก่อนปรับ');
                    }
                }
                $choice = $candidates[0];
                $owner = $people[$choice['type']][$choice['id']];
            }

            $oldUsername = (string) ($row->username ?? '');
            $username = 'robot_'.$uid;
            $password = null;
            $name = (string) $row->name;
            if ($owner !== null) {
                if ($choice['type'] === 'students') {
                    $username = $owner['student_code']; // Keep real student code as requested.
                } elseif ($owner['new_citizen'] !== null) {
                    $username = $owner['new_citizen'];
                }
                $password = $owner['new_phone'] === null ? null : preg_replace('/[^0-9]/', '', $owner['new_phone']);
                $name = $owner['name'];
            } elseif (preg_match('/^[0-9]{13}$/D', $oldUsername)) {
                // An officer/admin may have no linked teacher/executive record.
                // users has no phone column, so a phone-based password is impossible here.
                $username = $masker->citizenId($oldUsername);
            }
            if ($username === '') {
                throw new RuntimeException('พบ Student Code ว่างของบัญชีนักเรียน กรุณาตรวจแก้ก่อน');
            }
            if (isset($seenNames[$username])) {
                throw new RuntimeException('พบชื่อเข้าใช้ซ้ำหลังแปลงข้อมูล ไม่ได้แก้ข้อมูลใด ๆ กรุณาตรวจสอบ Account Mapping');
            }
            $seenNames[$username] = true;
            if ($password === null) {
                $noPhone++;
            }
            $accounts[$uid] = [
                'username' => $username,
                'password' => $password,
                'name' => $name,
            ];
        }
        return [
            'people' => $people,
            'users' => $accounts,
            'users_without_phone' => $noPhone,
            'multiple_owner_users' => $multiple,
            'guardian_links' => count($links),
            'departments' => $departments,
            'locked_password_hash' => $lockHash,
        ];
    }
}
