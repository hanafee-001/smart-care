<?php

namespace App\Services\ScheduleImport;

/**
 * ตัวแยกข้อมูลตารางสอนจากข้อความ PDF รูปแบบวิทยาลัยอาชีวศึกษายะลา (2/2569)
 * รับ text ที่ frontend อ่านด้วย PDF.js; ไม่เรียก shell command บน shared hosting
 * ตีความเฉพาะหน้ารายละเอียดตารางสอน ไม่อาศัยจำนวนแถวตายตัว
 */
final class SchedulePdfTextParser
{
    private const DAYS = [
        'จันทร์' => 1, 'อังคาร' => 2, 'พุธ' => 3,
        'พฤหัสบดี' => 4, 'ศุกร์' => 5, 'เสาร์' => 6, 'อาทิตย์' => 7,
    ];

    public function parse(string $text): array
    {
        if (strlen($text) > 300000) {
            throw new \InvalidArgumentException('ข้อความ PDF มีขนาดเกินกำหนด');
        }
        $text = str_replace(["\r\n", "\r", '', '', '', '', '', '', ''], ["\n", "\n", '์', '้', '่', '็', 'ี', 'ิ', 'ั'], $text);
        $lines = preg_split('/\n/u', $text) ?: [];
        $subjects = [];
        $rawRows = [];
        $activities = [];
        $warnings = [];
        $insideDetail = false;

        $year = null;
        $term = null;
        if (preg_match('/ภาคเรียน\s*(?:ที่\s*)?([1-3])\s*\/\s*(25\d{2})/u', $text, $m)) {
            $term = (int) $m[1];
            $year = (int) $m[2];
        } elseif (preg_match('/ตารางสอนภาคเรียนที่\s*([1-3])/u', $text, $a)
            && preg_match('/ปีการศึกษา\s*(25\d{2})/u', $text, $b)) {
            $term = (int) $a[1];
            $year = (int) $b[1];
        }

        // หน้าแรก: รายชื่อรายวิชา + ท. ป. น. ช. เช่น 2 2 3 4
        foreach ($lines as $line) {
            if (preg_match('/^\s*(\d{5}-\d{4})\s+(.+?)\s+(\d{1,2})\s+(\d{1,2})\s+(\d{1,2})\s+(\d{1,2})\s*$/u', $line, $m)) {
                $subjects[$m[1]] = [
                    'code' => $m[1], 'name' => trim($m[2]),
                    'theory_hours' => (int) $m[3], 'practice_hours' => (int) $m[4],
                    'credit' => (int) $m[5], 'weekly_hours' => (int) $m[6],
                ];
            }
        }

        // หน้า 2: รูปแบบสรุปรายวิชา 2-2-3 (fallback เมื่อหน้าแรกแยก text ไม่สมบูรณ์)
        foreach ($lines as $line) {
            if (preg_match_all('/(\d{5}-\d{4})\s+(.+?)\s+(\d{1,2})\s*-\s*(\d{1,2})\s*-\s*(\d{1,2})(?=\s|$)/u', $line, $matches, PREG_SET_ORDER)) {
                foreach ($matches as $m) {
                    if (!isset($subjects[$m[1]])) {
                        $subjects[$m[1]] = [
                            'code' => $m[1], 'name' => trim($m[2]),
                            'theory_hours' => (int) $m[3], 'practice_hours' => (int) $m[4],
                            'credit' => (int) $m[5],
                            'weekly_hours' => (int) $m[3] + (int) $m[4],
                        ];
                    }
                }
            }
        }

        foreach ($lines as $n => $line) {
            if (preg_match('/\bกลุ่มเรียน\s+รหัสวิชา\b/u', $line)) {
                $insideDetail = true;
                continue;
            }
            if (!$insideDetail) continue;
            if (preg_match('/รวมชั่วโมงสอน|ลงชื่อ\s*\.{3,}|รองผู้อำนวยการ/u', $line)) {
                $insideDetail = false;
                continue;
            }
            if (!preg_match('/^\s*(จันทร์|อังคาร|พุธ|พฤหัสบดี|ศุกร์|เสาร์|อาทิตย์)\s+(\d{1,2})(?:\s*-\s*(\d{1,2}))?\s+(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})\s+(.*?)\s*$/u', $line, $m)) {
                continue;
            }
            $start = (int) $m[2];
            $end = isset($m[3]) && $m[3] !== '' ? (int) $m[3] : $start;
            if ($start < 1 || $end > 20 || $end < $start) {
                $warnings[] = 'เลขคาบไม่ถูกต้องที่บรรทัด ' . ($n + 1);
                continue;
            }
            $payload = trim($m[6]);
            $base = [
                'day_of_week' => self::DAYS[$m[1]],
                'period_start' => $start, 'period_end' => $end,
                'time_start' => $m[4], 'time_end' => $m[5],
                'line_number' => $n + 1,
            ];
            if (preg_match('/^(\d{8,12})\s+(\d{5}-\d{4})\s+(.+)$/u', $payload, $g)) {
                $code = $g[2];
                [$name, $room] = $this->splitNameAndRoom($g[3], $subjects[$code]['name'] ?? null);
                if (!isset($subjects[$code])) {
                    $subjects[$code] = [
                        'code' => $code, 'name' => $name,
                        'theory_hours' => null, 'practice_hours' => null,
                        'credit' => null, 'weekly_hours' => null,
                    ];
                }
                $rawRows[] = $base + [
                    'group_code' => $g[1], 'subject_code' => $code,
                    'subject_name' => $subjects[$code]['name'] ?: $name,
                    'room' => $room,
                ];
            } elseif (preg_match('/(?:Home\s*Room|PLC)/iu', $payload, $a)) {
                $activities[] = $base + [
                    'activity' => preg_match('/PLC/iu', $payload) ? 'PLC' : 'Home Room',
                    'group_code' => preg_match('/^(\d{8,12})\s+/u', $payload, $g) ? $g[1] : null,
                ];
            } else {
                $warnings[] = 'อ่านรายการวัน ' . $m[1] . ' คาบ ' . $start . '-' . $end . ' ไม่ได้ (บรรทัด ' . ($n + 1) . ')';
            }
        }

        if (!$rawRows) {
            throw new \InvalidArgumentException('ไม่พบรายละเอียดคาบสอนใน PDF: ตรวจว่าเป็นรูปแบบตารางสอนที่รองรับและเลือกหน้า PDF ถูกต้อง');
        }
        if (count($rawRows) > 300) {
            throw new \InvalidArgumentException('จำนวนแถวตารางสอนเกิน 300 แถว');
        }

        // สอนร่วม: วัน + คาบเริ่ม/จบ + รหัสวิชาเหมือนกันในไฟล์เดียวกัน
        $merged = [];
        foreach ($rawRows as $row) {
            $key = implode('|', [$row['day_of_week'], $row['period_start'], $row['period_end'], $row['subject_code']]);
            if (!isset($merged[$key])) {
                $merged[$key] = [
                    'day_of_week' => $row['day_of_week'],
                    'period_start' => $row['period_start'], 'period_end' => $row['period_end'],
                    'time_start' => $row['time_start'], 'time_end' => $row['time_end'],
                    'subject_code' => $row['subject_code'], 'subject_name' => $row['subject_name'],
                    'room' => $row['room'], 'group_codes' => [], 'source_lines' => [],
                    'warnings' => [],
                ];
            }
            if ($merged[$key]['room'] !== $row['room']) {
                $merged[$key]['warnings'][] = 'กลุ่มเรียนใช้ห้องต่างกันในช่วงสอนร่วม';
            }
            if (in_array($row['group_code'], $merged[$key]['group_codes'], true)) {
                $merged[$key]['warnings'][] = 'กลุ่มเรียน ' . $row['group_code'] . ' ปรากฏซ้ำ';
            } else {
                $merged[$key]['group_codes'][] = $row['group_code'];
            }
            $merged[$key]['source_lines'][] = $row['line_number'];
        }

        $scheduleRows = array_values($merged);
        usort($scheduleRows, fn ($a, $b) => [$a['day_of_week'], $a['period_start'], $a['period_end'], $a['subject_code']]
            <=> [$b['day_of_week'], $b['period_start'], $b['period_end'], $b['subject_code']]);
        // การชนจริงคือช่วงคาบทับกัน แต่ไม่ได้รวมเป็นสอนร่วมแล้ว
        for ($i = 0; $i < count($scheduleRows); $i++) {
            for ($j = $i + 1; $j < count($scheduleRows); $j++) {
                $a = $scheduleRows[$i];
                $b = $scheduleRows[$j];
                if ($a['day_of_week'] !== $b['day_of_week']) break;
                if ($a['period_start'] <= $b['period_end'] && $b['period_start'] <= $a['period_end']) {
                    $scheduleRows[$i]['warnings'][] = 'คาบซ้อนกับรายวิชา ' . $b['subject_code'];
                    $scheduleRows[$j]['warnings'][] = 'คาบซ้อนกับรายวิชา ' . $a['subject_code'];
                }
            }
        }
        // ตรวจสอบจำนวนชั่วโมงรวมใน PDF: จับกรณีอ่านแถวไม่ครบเงียบ ๆ
        $parsedHours = array_sum(array_map(
            fn($r) => $r['period_end'] - $r['period_start'] + 1,
            array_merge($scheduleRows, $activities)
        ));
        $reportedHours = null;
        if (preg_match('/รวมจ.{1,12}ชั่วโมงที่สอน\s*(\d{1,3})/u', $text, $total)) {
            $reportedHours = (int) $total[1];
        }
        if ($reportedHours !== null && $parsedHours !== $reportedHours) {
            $warnings[] = 'ผลรวมชั่วโมงที่อ่านได้ ' . $parsedHours . ' ไม่ตรงกับจำนวนชั่วโมงใน PDF ' . $reportedHours;
        }

        return [
            'reported_hours' => $reportedHours, 'parsed_hours' => $parsedHours,
            'term' => $term, 'academic_year_be' => $year,
            'subjects' => array_values($subjects), 'raw_rows_count' => count($rawRows),
            'schedules' => $scheduleRows, 'activities' => $activities,
            'warnings' => $warnings,
        ];
    }

    private function splitNameAndRoom(string $raw, ?string $knownName): array
    {
        $raw = trim((string) preg_replace('/\s+-\s+-\s*$/u', '', $raw));
        if ($knownName && strncmp($raw, $knownName, strlen($knownName)) === 0) {
            $remaining = trim(substr($raw, strlen($knownName)));
            return [$knownName, $remaining !== '' ? $remaining : null];
        }
        if (preg_match('/^(.+?)\s{2,}(.+)$/u', $raw, $m)) {
            return [trim($m[1]), trim($m[2])];
        }
        if (preg_match('/^(.+?)\s+(\d{2,4}|สถานประกอบการ)$/u', $raw, $m)) {
            return [trim($m[1]), trim($m[2])];
        }
        return [$raw, null];
    }
}
