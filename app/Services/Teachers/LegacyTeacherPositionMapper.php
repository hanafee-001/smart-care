<?php

namespace App\Services\Teachers;

class LegacyTeacherPositionMapper
{
    public function map(?string $legacy): ?array
    {
        $normalized = preg_replace('/\s+/u', ' ', trim((string) $legacy));

        return match ($normalized) {
            'ครู', 'ครู คศ.1' => $this->result('teacher', 'k1'),
            'ครู คศ.2', 'ครู วิทยฐานะ ครูชำนาญการ' => $this->result('teacher', 'k2'),
            'ครู คศ.3', 'ครู วิทยฐานะ ครูชำนาญการพิเศษ' => $this->result('teacher', 'k3'),
            'ครู คศ.4', 'ครู วิทยฐานะ ครูเชี่ยวชาญ' => $this->result('teacher', 'k4'),
            'ครูผู้ช่วย' => $this->result('assistant_teacher'),
            'พนักงานบริหารทั่วไป (ครู)',
            'พนักงานบริหารทั่วไป(ครู)',
            'พนักงานราชการทั่วไป (ครู)',
            'พนักงานราชการ (ครู)',
            'พนักงานราชการครู' => $this->result('government_teacher'),
            'ครูพิเศษสอน', 'ครูจ้างสอน' => $this->result('special_teacher'),
            default => null,
        };
    }

    private function result(string $positionCode, ?string $rankCode = null): array
    {
        return [
            'position_code' => $positionCode,
            'rank_code' => $rankCode,
        ];
    }
}
