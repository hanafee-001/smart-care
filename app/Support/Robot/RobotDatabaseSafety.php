<?php

namespace App\Support\Robot;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use RuntimeException;

/**
 * ตรวจความปลอดภัยและ Schema จริงจากรายงานวันที่ 2026-11-23
 * ใช้เฉพาะฐานสำเนา local เท่านั้น
 */
final class RobotDatabaseSafety
{
    public const CLEAR_TABLES = [
        'attendance_records',
        'attendance_sessions',
        'class_schedule_student_groups',
        'class_schedules',
        'failed_jobs',
        'morning_assembly_group_settings',
        'morning_assembly_records',
        'morning_assembly_sessions',
        'morning_assembly_student_exemptions',
        'notification_event_logs',
        'notification_messages',
        'notifications',
        'password_resets',
        'personal_access_tokens',
        'push_subscriptions',
        'student_enrollments',
        'teaching_supervision_assignments',
        'teaching_supervision_cycles',
        'teaching_supervision_evaluation_scores',
        'teaching_supervision_evaluations',
        'teaching_supervision_form_items',
        'teaching_supervision_form_sections',
        'teaching_supervision_submissions',
        'teaching_supervision_team_members',
        'teaching_supervision_teams',
        'teaching_supervision_upload_chunks',
        'teaching_supervision_upload_sessions',
    ];

    public static function markerPath(): string
    {
        return storage_path('app/robot-prepare/prepared.json');
    }

    public static function reportPath(): string
    {
        return storage_path('app/robot-prepare/report.json');
    }

    public static function snapshotPath(): string
    {
        return base_path('resources/robot/expected_schema.json');
    }

    public static function assertLocalEnvironment(bool $requireOptIn = false): void
    {
        if (config('app.env') !== 'local') {
            throw new RuntimeException('คำสั่งนี้อนุญาตเฉพาะ APP_ENV=local เท่านั้น');
        }

        if (config('database.default') !== 'mysql') {
            throw new RuntimeException('ต้องใช้ default connection=mysql เท่านั้น');
        }

        $conn = config('database.connections.mysql');
        $host = $conn['host'] ?? null;
        if (!is_string($host) || !in_array(strtolower($host), ['127.0.0.1', 'localhost', '::1'], true)) {
            throw new RuntimeException('DB_HOST ต้องชี้ localhost เท่านั้น (ห้ามออนไลน์/remote DB)');
        }

        if (!empty($conn['url']) || !empty($conn['read']) || !empty($conn['write'])) {
            throw new RuntimeException('ไม่อนุญาต DB URL/read/write connection แบบแยกสำหรับเครื่องมือเตรียม Demo');
        }

        $allowed = config('smartcare_robot_prepare.allowed_database');
        $database = DB::connection('mysql')->getDatabaseName();
        if ($database !== $allowed || $database !== 'smart_care_robot_db') {
            throw new RuntimeException("ฐานข้อมูลต้องเป็น smart_care_robot_db เท่านั้น (ปัจจุบัน={$database})");
        }

        $selected = DB::connection('mysql')->selectOne('SELECT DATABASE() AS db');
        if (!$selected || $selected->db !== 'smart_care_robot_db') {
            throw new RuntimeException('SELECT DATABASE() ไม่ใช่ฐาน local ที่กำหนด');
        }

        if ($requireOptIn && config('smartcare_robot_prepare.enabled') !== true) {
            throw new RuntimeException('ต้องตั้ง SMARTCARE_ROBOT_PREPARE_ENABLED=true ใน .env ของโปรเจกต์สำเนาก่อน');
        }
    }

    /** @return array<string, mixed> */
    public static function loadExpected(): array
    {
        if (!File::exists(self::snapshotPath())) {
            throw new RuntimeException('ไม่พบ resources/robot/expected_schema.json');
        }
        $result = json_decode(File::get(self::snapshotPath()), true);
        if (!is_array($result) || ($result['database'] ?? '') !== 'smart_care_robot_db') {
            throw new RuntimeException('Snapshot เสียหายหรือไม่ใช่ฐานที่กำหนด');
        }
        return $result;
    }

    /**
     * ข้อมูลโครงสร้างอย่างเดียว ไม่อ่านค่าข้อมูลบุคคล
     * @return array<string, mixed>
     */
    public static function inspectSchema(): array
    {
        self::assertLocalEnvironment();
        $database = 'smart_care_robot_db';
        $tables = DB::connection('mysql')->select(
            'SELECT TABLE_NAME AS table_name FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = ? ORDER BY TABLE_NAME',
            [$database, 'BASE TABLE']
        );
        $result = [];
        foreach ($tables as $table) {
            $result[$table->table_name] = ['columns' => [], 'foreign_keys' => []];
        }

        $columns = DB::connection('mysql')->select(
            'SELECT TABLE_NAME AS table_name, COLUMN_NAME AS column_name, COLUMN_TYPE AS column_type, IS_NULLABLE AS is_nullable '
            .'FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME, COLUMN_NAME',
            [$database]
        );
        foreach ($columns as $col) {
            $result[$col->table_name]['columns'][$col->column_name] = [
                'type' => $col->column_type,
                'nullable' => $col->is_nullable === 'YES',
            ];
        }

        $fks = DB::connection('mysql')->select(
            'SELECT k.TABLE_NAME AS table_name, k.COLUMN_NAME AS column_name, '
            .'k.REFERENCED_TABLE_NAME AS ref_table, k.REFERENCED_COLUMN_NAME AS ref_column, '
            .'r.DELETE_RULE AS on_delete '
            .'FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE k '
            .'JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS r '
            .'ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME '
            .'AND r.TABLE_NAME = k.TABLE_NAME '
            .'WHERE k.TABLE_SCHEMA = ? AND k.REFERENCED_TABLE_NAME IS NOT NULL '
            .'ORDER BY k.TABLE_NAME, k.COLUMN_NAME, k.REFERENCED_TABLE_NAME',
            [$database]
        );
        foreach ($fks as $fk) {
            $result[$fk->table_name]['foreign_keys'][] = [
                'column' => $fk->column_name,
                'ref_table' => $fk->ref_table,
                'ref_column' => $fk->ref_column,
                'on_delete' => $fk->on_delete,
            ];
        }
        ksort($result);
        return $result;
    }

    /** ตรวจว่าฐานจริงตรง Snapshot 58 ตาราง/651 คอลัมน์/105 FK และ migration 66 รายการ */
    public static function assertSchemaExact(): array
    {
        $expected = self::loadExpected();
        $actual = self::inspectSchema();
        if ($actual !== $expected['tables']) {
            $old = array_keys($expected['tables']);
            $new = array_keys($actual);
            $missing = array_values(array_diff($old, $new));
            $unexpected = array_values(array_diff($new, $old));
            $details = 'missing='.implode(',', $missing).' unexpected='.implode(',', $unexpected);
            throw new RuntimeException('Schema ไม่ตรงกับไฟล์ Audit ล่าสุด! '.$details.' กรุณาตรวจอีกครั้งก่อนปรับข้อมูล');
        }

        $applied = DB::connection('mysql')->table('migrations')->pluck('migration')->sort()->values()->all();
        $files = glob(database_path('migrations/*.php')) ?: [];
        $source = array_map(static function ($filename) {
            return basename($filename, '.php');
        }, $files);
        sort($source);
        if ($applied !== $source || count($applied) !== 66) {
            throw new RuntimeException('Migration ในฐานข้อมูลและ Source ไม่ตรงกัน / ไม่ใช่ 66 รายการ');
        }

        foreach (self::CLEAR_TABLES as $name) {
            if (!array_key_exists($name, $actual)) {
                throw new RuntimeException('ไม่พบตารางที่จะล้าง: '.$name);
            }
        }
        return $expected;
    }

    /**
     * จัดเรียงจากตารางลูกก่อนตารางแม่ โดยตรวจ FK จริง และห้ามทิ้ง FK ให้ชี้ตารางที่ล้าง
     * @return string[]
     */
    public static function deletionOrder(array $schema): array
    {
        $targets = array_fill_keys(self::CLEAR_TABLES, true);
        $deps = [];
        foreach (self::CLEAR_TABLES as $t) {
            $deps[$t] = [];
        }
        foreach ($schema['tables'] as $child => $info) {
            foreach ($info['foreign_keys'] as $fk) {
                $parent = $fk['ref_table'];
                if (!isset($targets[$parent])) {
                    continue;
                }
                if (!isset($targets[$child])) {
                    throw new RuntimeException("มีตารางที่จะเก็บ ({$child}) อ้าง FK ถึงตารางที่จะล้าง ({$parent})");
                }
                if ($parent !== $child) {
                    $deps[$parent][$child] = true;
                }
            }
        }
        $order = [];
        while ($deps) {
            $ready = [];
            foreach ($deps as $table => $children) {
                if (!$children) {
                    $ready[] = $table;
                }
            }
            sort($ready);
            if (!$ready) {
                throw new RuntimeException('พบวงจร Foreign Key ระหว่างตารางที่ต้องล้าง ต้องแก้เป็นกรณีพิเศษก่อน');
            }
            foreach ($ready as $table) {
                $order[] = $table;
                unset($deps[$table]);
                foreach ($deps as &$children) {
                    unset($children[$table]);
                }
                unset($children);
            }
        }
        return $order;
    }

    /** @return array<string,int> */
    public static function rowCounts(array $tables): array
    {
        $counts = [];
        foreach ($tables as $name) {
            $counts[$name] = (int) DB::connection('mysql')->table($name)->count();
        }
        return $counts;
    }

    public static function checkOrphans(array $schema): array
    {
        $issues = [];
        foreach ($schema['tables'] as $child => $info) {
            foreach ($info['foreign_keys'] as $fk) {
                $parent = $fk['ref_table'];
                $column = $fk['column'];
                $reference = $fk['ref_column'];
                // ชื่อตาราง/คอลัมน์ทั้งหมดผ่าน exact schema snapshot มาแล้ว
                $sql = "SELECT COUNT(*) AS n FROM `{$child}` c LEFT JOIN `{$parent}` p "
                    ."ON c.`{$column}` = p.`{$reference}` "
                    ."WHERE c.`{$column}` IS NOT NULL AND p.`{$reference}` IS NULL";
                $found = DB::connection('mysql')->selectOne($sql);
                if ((int)$found->n > 0) {
                    $issues[] = "{$child}.{$column} -> {$parent}.{$reference}: {$found->n}";
                }
            }
        }
        return $issues;
    }
}
