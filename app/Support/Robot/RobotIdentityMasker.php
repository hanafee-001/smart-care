<?php

namespace App\Support\Robot;

use RuntimeException;

/**
 * In-memory mappings only. No original personal values are written to files/logs.
 * IMPORTANT: This is pseudonymisation, NOT anonymisation.
 */
final class RobotIdentityMasker
{
    private array $citizenMap = [];
    private array $originalCitizenIds = [];
    private array $usedCitizenIds = [];
    private array $phoneSuffixMap = [];

    public const SURNAMES = [
        'ศรีสวัสดิ์', 'สุขสวัสดิ์', 'วัฒนชัย', 'พงษ์พิพัฒน์', 'บุญประเสริฐ',
        'จันทร์เจริญ', 'แก้วประเสริฐ', 'ธรรมรักษ์', 'ทองวัฒนา', 'วงศ์สุวรรณ',
        'พัฒนกิจ', 'อินทร์ประเสริฐ', 'ศิริพงศ์', 'จิตรวัฒน์', 'สุขเจริญ',
        'รัตนากุล', 'เจริญสุข', 'เพชรวงศ์', 'ปรีชาวัฒน์', 'นาคสกุล',
    ];

    public function registerOriginalCitizenId($input): void
    {
        if ($input === null || trim((string) $input) === '') {
            return;
        }
        $value = trim((string) $input);
        if (!preg_match('/^[0-9]{13}$/D', $value)) {
            throw new RuntimeException('พบเลขบัตรที่ไม่ใช่ตัวเลข 13 หลัก ต้องแก้ข้อมูลต้นทางหรือกำหนดวิธีจัดการก่อน');
        }
        $this->originalCitizenIds[$value] = true;
    }

    public function citizenId($input): ?string
    {
        if ($input === null || trim((string) $input) === '') {
            return null;
        }
        $old = trim((string) $input);
        $this->registerOriginalCitizenId($old);
        if (isset($this->citizenMap[$old])) {
            return $this->citizenMap[$old];
        }
        // Exactly four positions change: indices 3, 6, 9 and check digit 12.
        // Recompute/check digit and retry until the fourth digit also differs.
        $positions = [3, 6, 9];
        for ($attempt = 0; $attempt < 1000; $attempt++) {
            $new = $old;
            foreach ($positions as $index) {
                $new[$index] = $this->differentDigit($old[$index]);
            }
            $new[12] = self::checkDigit(substr($new, 0, 12));
            if ($new[12] === $old[12]) {
                continue;
            }
            if (isset($this->usedCitizenIds[$new]) || isset($this->originalCitizenIds[$new])) {
                continue;
            }
            $this->usedCitizenIds[$new] = true;
            $this->citizenMap[$old] = $new;
            return $new;
        }
        throw new RuntimeException('ไม่สามารถสร้างเลขบัตรตัวอย่างที่ไม่ซ้ำโดยเปลี่ยนเพียง 4 หลักได้');
    }

    public function phone($input): ?string
    {
        if ($input === null || trim((string) $input) === '') {
            return null;
        }
        $old = trim((string) $input);
        $digits = preg_replace('/[^0-9]/', '', $old);
        if (strlen($digits) < 9 || strlen($digits) > 12) {
            throw new RuntimeException('พบเบอร์โทรศัพท์ที่รูปแบบไม่รองรับ (ต้องมีตัวเลข 9–12 หลัก)');
        }
        if (!isset($this->phoneSuffixMap[$digits])) {
            $oldSuffix = substr($digits, -3);
            $newSuffix = '';
            for ($i = 0; $i < 3; $i++) {
                $newSuffix .= $this->differentDigit($oldSuffix[$i]);
            }
            $this->phoneSuffixMap[$digits] = $newSuffix;
        }
        $newSuffix = $this->phoneSuffixMap[$digits];
        preg_match_all('/[0-9]/', $old, $found, PREG_OFFSET_CAPTURE);
        $indexes = array_column($found[0], 1);
        // Preserve original punctuation/formatting; change only last 3 digits.
        foreach (array_slice($indexes, -3) as $i => $position) {
            $old[$position] = $newSuffix[$i];
        }
        return $old;
    }

    public static function validCitizenId(string $value): bool
    {
        return preg_match('/^[0-9]{13}$/D', $value) === 1
            && self::checkDigit(substr($value, 0, 12)) === $value[12];
    }

    public static function checkDigit(string $twelve): string
    {
        if (!preg_match('/^[0-9]{12}$/D', $twelve)) {
            throw new RuntimeException('เลขบัตรสำหรับคำนวณ Check Digit ต้องมี 12 หลัก');
        }
        $sum = 0;
        for ($i = 0; $i < 12; $i++) {
            $sum += (int) $twelve[$i] * (13 - $i);
        }
        return (string) ((11 - ($sum % 11)) % 10);
    }

    private function differentDigit(string $old): string
    {
        $digit = random_int(0, 8);
        $oldInt = (int) $old;
        return (string) ($digit >= $oldInt ? $digit + 1 : $digit);
    }
}
