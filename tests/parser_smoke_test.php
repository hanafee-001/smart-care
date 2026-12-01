<?php
require __DIR__ . '/../app/Services/ScheduleImport/SchedulePdfTextParser.php';
use App\Services\ScheduleImport\SchedulePdfTextParser;
$source = file_get_contents(__DIR__ . '/Fixtures/schedule-pdf-sample-extracted.txt');
$result = (new SchedulePdfTextParser())->parse($source);
$assertions = [
    'ภาคเรียนที่ 2' => $result['term'] === 2,
    'ปีการศึกษา 2569' => $result['academic_year_be'] === 2569,
    'รายวิชา 5' => count($result['subjects']) === 5,
    'แถวรายวิชา 14' => $result['raw_rows_count'] === 14,
    'ตารางสอนรวม 9 ช่วง' => count($result['schedules']) === 9,
    'Home Room + PLC' => count($result['activities']) === 2,
    'ตารางสอนร่วม 5 ช่วง' => count(array_filter($result['schedules'], fn($v) => count($v['group_codes']) === 2)) === 5,
    'ไม่มีการชนระหว่างรายวิชา' => count(array_filter($result['schedules'], fn($v) => $v['warnings'] !== [])) === 0,
];
foreach ($assertions as $label => $passed) {
    echo ($passed ? 'PASS' : 'FAIL') . ': ' . $label . "\n";
    if (!$passed) exit(1);
}
$shortened = preg_replace('/^\s*จันทร.*?\n/um', '', $source, 1);
$shortenedParsed = (new SchedulePdfTextParser())->parse($shortened);
if ($shortenedParsed['raw_rows_count'] !== 13) { throw new RuntimeException('Dynamic row count test failed'); }
echo "PASS: dynamic row count\n";

$geometry = (new SchedulePdfTextParser())->parse(file_get_contents(__DIR__ . '/Fixtures/geometry-extracted-sample.txt'));
if ($geometry['raw_rows_count'] !== 14 || count($geometry['schedules']) !== 9 || $geometry['term'] !== 2 || $geometry['academic_year_be'] !== 2569) { throw new RuntimeException('Geometry-like text failed'); }
echo "PASS: geometry-like text layout\n";

$synthetic = str_replace('693191002 31910-2011', '693191002 31910-2005', $source);
$conflict = (new SchedulePdfTextParser())->parse($synthetic);
if (!array_filter($conflict['schedules'], fn($s) => count($s['warnings']) > 0)) { throw new RuntimeException('Overlap detection failed'); }
echo "PASS: different subject same slot flagged\n";
