<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Smart Care Robot — Schema Inspector (READ-ONLY)
 *
 * อ่านเฉพาะโครงสร้างฐานข้อมูล ตาราง ความสัมพันธ์ และประวัติ Migration
 * ไม่อ่านค่าข้อมูลบุคคล ไม่ UPDATE / DELETE / TRUNCATE / DROP / MIGRATE
 *
 * Laravel 9+, MySQL / MariaDB
 */
class InspectSmartCareRobotDatabase extends Command
{
    protected $signature = 'smartcare:robot-inspect
                            {--counts : นับจำนวนแถวของแต่ละตาราง (ไม่อ่านค่าในแถว แต่ใช้เวลานานกว่าปกติ)}';

    protected $description = 'ตรวจสอบ Schema และ Foreign Key ของฐาน Smart Care Robot แบบอ่านอย่างเดียว';

    public function handle(): int
    {
        try {
            [$connectionName, $databaseName] = $this->validateLocalRobotConnection();
            $connection = DB::connection($connectionName);

            $this->info('Smart Care Robot — ตรวจโครงสร้างฐานข้อมูลแบบอ่านอย่างเดียว');
            $this->line('Connection: ' . $connectionName);
            $this->line('Database: ' . $databaseName);
            $this->line('ไม่มีคำสั่งแก้ไขหรือลบข้อมูลในเครื่องมือนี้');

            // ใช้ INFORMATION_SCHEMA เท่านั้น ไม่มีการ SELECT ข้อมูลรายบุคคล
            $tables = $connection->select(
                'SELECT TABLE_NAME AS table_name, TABLE_TYPE AS table_type, ENGINE AS engine
                 FROM INFORMATION_SCHEMA.TABLES
                 WHERE TABLE_SCHEMA = ?
                 ORDER BY TABLE_NAME',
                [$databaseName]
            );

            if (count($tables) === 0) {
                $this->error('ไม่พบตารางในฐานที่กำหนด กรุณาตรวจว่ามีการ Import ฐานสำเนาแล้ว');
                return self::FAILURE;
            }

            $columns = $connection->select(
                'SELECT TABLE_NAME AS table_name,
                        COLUMN_NAME AS column_name,
                        COLUMN_TYPE AS column_type,
                        IS_NULLABLE AS is_nullable,
                        COLUMN_KEY AS column_key,
                        EXTRA AS extra
                 FROM INFORMATION_SCHEMA.COLUMNS
                 WHERE TABLE_SCHEMA = ?
                 ORDER BY TABLE_NAME, ORDINAL_POSITION',
                [$databaseName]
            );

            $foreignKeys = $connection->select(
                'SELECT k.TABLE_NAME AS table_name,
                        k.COLUMN_NAME AS column_name,
                        k.CONSTRAINT_NAME AS constraint_name,
                        k.REFERENCED_TABLE_NAME AS referenced_table,
                        k.REFERENCED_COLUMN_NAME AS referenced_column,
                        r.DELETE_RULE AS on_delete,
                        r.UPDATE_RULE AS on_update
                 FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE k
                 LEFT JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS r
                   ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA
                  AND r.TABLE_NAME = k.TABLE_NAME
                  AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
                 WHERE k.TABLE_SCHEMA = ?
                   AND k.REFERENCED_TABLE_NAME IS NOT NULL
                 ORDER BY k.TABLE_NAME, k.CONSTRAINT_NAME, k.ORDINAL_POSITION',
                [$databaseName]
            );

            $indexes = $connection->select(
                'SELECT TABLE_NAME AS table_name,
                        INDEX_NAME AS index_name,
                        COLUMN_NAME AS column_name,
                        NON_UNIQUE AS non_unique,
                        SEQ_IN_INDEX AS sequence_in_index
                 FROM INFORMATION_SCHEMA.STATISTICS
                 WHERE TABLE_SCHEMA = ?
                 ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX',
                [$databaseName]
            );

            $columnsByTable = $this->groupBy($columns, 'table_name');
            $foreignKeysByTable = $this->groupBy($foreignKeys, 'table_name');
            $indexesByTable = $this->groupBy($indexes, 'table_name');

            $tableDetails = [];
            $countsRequested = (bool) $this->option('counts');

            foreach ($tables as $table) {
                $name = (string) $table->table_name;
                $fields = $columnsByTable[$name] ?? [];
                $classification = $this->suggestPolicy($name);

                $detail = [
                    'name' => $name,
                    'type' => $table->table_type,
                    'engine' => $table->engine,
                    // เป็นข้อเสนอให้ทบทวนเท่านั้น คำสั่งนี้ไม่ทำอะไรกับข้อมูล
                    'suggested_policy' => $classification,
                    'sensitive_columns_to_review' => $this->findSensitiveColumns($fields),
                    'columns' => $fields,
                    'foreign_keys' => $foreignKeysByTable[$name] ?? [],
                    'indexes' => $indexesByTable[$name] ?? [],
                ];

                if ($countsRequested && $table->table_type === 'BASE TABLE') {
                    // Query Builder จะ quote ชื่อตารางให้; นับจำนวนอย่างเดียว
                    try {
                        $detail['row_count'] = (int) $connection->table($name)->count();
                    } catch (Throwable $e) {
                        $detail['row_count'] = null;
                        $detail['row_count_error'] = 'ไม่สามารถนับจำนวนได้';
                    }
                }

                $tableDetails[] = $detail;
            }

            $migrationInfo = $this->inspectMigrations($connection, $tableDetails);

            $report = [
                'report_type' => 'smart_care_robot_schema_readonly',
                'generated_at' => date('c'),
                'app_environment' => app()->environment(),
                'db_connection' => $connectionName,
                'db_database' => $databaseName,
                'row_values_exported' => false,
                'counts_requested' => $countsRequested,
                'database_engine' => 'MySQL/MariaDB',
                'summary' => [
                    'tables' => count($tableDetails),
                    'foreign_key_relations' => count($foreignKeys),
                    'columns' => count($columns),
                ],
                'migration_audit' => $migrationInfo,
                'tables' => $tableDetails,
                'important_notes' => [
                    'Suggested policies are heuristic labels, not deletion instructions.',
                    'This export contains schema metadata only, not row data.',
                    'A copied database may still contain real personal data: do not grant student access before a separate sanitization step.',
                    'The inspector never changes data or schema.',
                ],
            ];

            $reportDir = storage_path('app/robot-audit');
            if (!is_dir($reportDir) && !mkdir($reportDir, 0700, true) && !is_dir($reportDir)) {
                throw new \RuntimeException('ไม่สามารถสร้างโฟลเดอร์รายงานได้: ' . $reportDir);
            }

            $jsonPath = $reportDir . DIRECTORY_SEPARATOR . 'smart_care_robot_schema.json';
            $txtPath = $reportDir . DIRECTORY_SEPARATOR . 'smart_care_robot_summary.txt';

            $json = json_encode(
                $report,
                JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR
            );
            if (file_put_contents($jsonPath, $json) === false) {
                throw new \RuntimeException('ไม่สามารถเขียนไฟล์ JSON ได้');
            }
            if (file_put_contents($txtPath, $this->formatSummary($tableDetails, $foreignKeys, $migrationInfo)) === false) {
                throw new \RuntimeException('ไม่สามารถเขียนไฟล์สรุปได้');
            }

            $this->newLine();
            $this->info('ตรวจสอบสำเร็จ (ไม่มีการเปลี่ยนข้อมูล)');
            $this->line('ตาราง: ' . count($tableDetails) . ' | คอลัมน์: ' . count($columns) . ' | Foreign Key: ' . count($foreignKeys));
            $this->line('JSON: ' . $jsonPath);
            $this->line('TXT:  ' . $txtPath);
            $this->warn('ส่งเฉพาะไฟล์ JSON และ TXT ที่สร้างจากคำสั่งนี้ ไม่ต้องส่ง SQL ที่มีข้อมูลจริง');

            return self::SUCCESS;
        } catch (Throwable $e) {
            $this->error('หยุดการตรวจสอบ: ' . $e->getMessage());
            $this->warn('ฐานข้อมูลไม่ได้ถูกแก้ไข');
            return self::FAILURE;
        }
    }

    /**
     * Fail closed: อ่านเฉพาะฐานสำเนาที่อยู่บนเครื่องพัฒนาเท่านั้น
     * ตรวจ environment, driver, DB name, DB host และการตั้งค่า URL/Read/Write
     */
    private function validateLocalRobotConnection(): array
    {
        if (!app()->environment(['local', 'testing'])) {
            throw new \RuntimeException('อนุญาตเฉพาะ APP_ENV=local หรือ testing เท่านั้น');
        }

        $connectionName = (string) config('database.default');
        $config = config('database.connections.' . $connectionName);

        if (!is_array($config) || ($config['driver'] ?? null) !== 'mysql') {
            throw new \RuntimeException('ตัวอย่างนี้รองรับเฉพาะ MySQL/MariaDB เท่านั้น');
        }

        $databaseName = (string) ($config['database'] ?? '');
        if (!preg_match('/^smart_care_robot(?:_[a-z0-9_]+)?$/i', $databaseName)) {
            throw new \RuntimeException(
                'ชื่อฐานข้อมูลต้องเป็น smart_care_robot หรือ smart_care_robot_* เพื่อป้องกันการเชื่อมฐานจริง (ขณะนี้: ' .
                $databaseName . ')'
            );
        }

        $allowed = ['127.0.0.1', 'localhost', '::1'];
        $hosts = [$config['host'] ?? ''];

        foreach (['read', 'write'] as $side) {
            if (isset($config[$side]['host'])) {
                $moreHosts = $config[$side]['host'];
                foreach ((array) $moreHosts as $host) {
                    $hosts[] = $host;
                }
            }
        }

        if (!empty($config['url'])) {
            $urlHost = parse_url((string) $config['url'], PHP_URL_HOST);
            $hosts[] = $urlHost ?: 'invalid-url';
        }

        foreach ($hosts as $host) {
            foreach ((array) $host as $single) {
                if (!in_array(strtolower((string) $single), $allowed, true)) {
                    throw new \RuntimeException(
                        'DB_HOST ต้องเป็น localhost / 127.0.0.1 / ::1 เท่านั้น (ตรวจ config, DB_URL, read/write ด้วย)'
                    );
                }
            }
        }

        return [$connectionName, $databaseName];
    }

    private function groupBy(array $records, string $property): array
    {
        $grouped = [];
        foreach ($records as $record) {
            $key = (string) $record->{$property};
            $grouped[$key][] = (array) $record;
        }
        return $grouped;
    }

    /**
     * ข้อเสนอคร่าว ๆ จากชื่อตาราง เพื่อใช้ประกอบการพิจารณาเท่านั้น
     */
    private function suggestPolicy(string $name): string
    {
        $name = strtolower($name);

        if ($name === 'migrations') {
            return 'PRESERVE_MIGRATION_HISTORY';
        }
        if (preg_match('/^(teaching_supervision_|attendance_|morning_assembly_)/', $name)) {
            return 'REVIEW_CLEAR_OPERATIONAL_DATA';
        }
        if (preg_match('/(enrollment|class_schedule|attendance_session|attendance_record)/', $name)) {
            return 'REVIEW_CLEAR_OPERATIONAL_DATA';
        }
        if (preg_match('/(personal_access_token|sessions?$|password_reset|notifications?$|webpush|web_push|push_subscription|device_token|failed_jobs|job_batches|^jobs$|^cache)/', $name)) {
            return 'REVIEW_CLEAR_AUTH_AND_LOG_DATA';
        }
        if (preg_match('/(users?$|teachers?$|students?$|guardians?$|parents?$|officers?$|executives?$)/', $name)) {
            return 'REVIEW_SANITIZE_PERSONAL_DATA';
        }
        if (preg_match('/^(academic_|departments?$|programs?$|education_levels?$|subjects?$|student_groups?$|student_group_advisors$|teacher_positions?$|teacher_ranks?$)/', $name)) {
            return 'REVIEW_PRESERVE_REFERENCE_DATA';
        }
        return 'REVIEW_MANUALLY';
    }

    private function findSensitiveColumns(array $columns): array
    {
        $flagged = [];
        $pattern = '/(citizen|national|identity|id_card|passport|phone|mobile|tel(ephone)?|email|address|birth|gender|religion|health|disab|salary|bank|account_number|password|secret|token|key|photo|avatar|portrait|image|file|path|attachment|video|audio|guardian|parent|student_code|first_name|last_name|username|line_id)/i';

        foreach ($columns as $column) {
            $name = (string) ($column['column_name'] ?? '');
            if (preg_match($pattern, $name)) {
                $flagged[] = $name;
            }
        }
        return $flagged;
    }

    private function inspectMigrations($connection, array $tables): array
    {
        $tableNames = array_column($tables, 'name');
        $hasMigrations = in_array('migrations', $tableNames, true);
        $applied = [];
        if ($hasMigrations) {
            // อ่านเฉพาะชื่อไฟล์ Migration และ batch ไม่ดึงข้อมูลผู้ใช้
            foreach ($connection->table('migrations')->orderBy('batch')->orderBy('migration')->get(['migration', 'batch']) as $record) {
                $applied[] = [
                    'migration' => (string) $record->migration,
                    'batch' => (int) $record->batch,
                ];
            }
        }

        $diskFiles = glob(database_path('migrations/*.php')) ?: [];
        $diskMigrations = array_map(static function ($path) {
            return pathinfo($path, PATHINFO_FILENAME);
        }, $diskFiles);
        sort($diskMigrations);

        $appliedNames = array_column($applied, 'migration');
        return [
            'migration_table_present' => $hasMigrations,
            'applied_count' => count($applied),
            'migration_file_count' => count($diskMigrations),
            'applied_not_present_in_source' => array_values(array_diff($appliedNames, $diskMigrations)),
            'source_not_recorded_as_applied' => array_values(array_diff($diskMigrations, $appliedNames)),
            'applied' => $applied,
        ];
    }

    private function formatSummary(array $tables, array $foreignKeys, array $migrations): string
    {
        $out = [
            'SMART CARE ROBOT — READ-ONLY SCHEMA AUDIT',
            'ไม่มีการอ่านค่าข้อมูลบุคคลหรือปรับฐานข้อมูล',
            'Suggested policy = ข้อเสนอให้ตรวจสอบ ไม่ใช่คำสั่งลบ',
            'Tables: ' . count($tables),
            'Foreign key links: ' . count($foreignKeys),
            'Migrations applied: ' . $migrations['applied_count'],
            'Migration source files: ' . $migrations['migration_file_count'],
            '',
            '--- TABLES / SUGGESTED POLICY ---',
        ];

        foreach ($tables as $t) {
            $line = $t['name'] . ' | ' . $t['suggested_policy'];
            if (array_key_exists('row_count', $t)) {
                $line .= ' | rows=' . ($t['row_count'] === null ? '?' : $t['row_count']);
            }
            $line .= ' | FK out=' . count($t['foreign_keys']);
            $out[] = $line;
            if ($t['sensitive_columns_to_review']) {
                $out[] = '    Review columns: ' . implode(', ', $t['sensitive_columns_to_review']);
            }
        }

        $out[] = '';
        $out[] = '--- FOREIGN KEY LINKS (CHILD -> PARENT) ---';
        foreach ($foreignKeys as $fk) {
            $out[] = $fk->table_name . '.' . $fk->column_name .
                ' -> ' . $fk->referenced_table . '.' . $fk->referenced_column .
                ' | on_delete=' . ($fk->on_delete ?: 'unknown');
        }

        $out[] = '';
        $out[] = '--- MIGRATION STATUS ---';
        $out[] = 'On DB but file absent: ' . implode(', ', $migrations['applied_not_present_in_source']);
        $out[] = 'On disk but not applied: ' . implode(', ', $migrations['source_not_recorded_as_applied']);
        $out[] = '';
        $out[] = 'NOTE: Do NOT execute migrate:fresh, migrate:refresh, TRUNCATE, or disable FK checks on the imported database.';

        return implode(PHP_EOL, $out) . PHP_EOL;
    }
}
