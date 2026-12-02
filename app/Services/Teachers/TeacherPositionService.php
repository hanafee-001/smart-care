<?php

namespace App\Services\Teachers;

use App\Models\TeacherPosition;
use App\Models\TeacherRank;
use Illuminate\Validation\ValidationException;

class TeacherPositionService
{
    public function resolveForSave(int $positionId, ?int $rankId): array
    {
        $position = TeacherPosition::query()
            ->whereKey($positionId)
            ->where('is_active', true)
            ->first();

        if (! $position) {
            throw ValidationException::withMessages([
                'teacher_position_id' => 'ตำแหน่งครูที่เลือกไม่ถูกต้องหรือปิดใช้งานแล้ว',
            ]);
        }

        $rank = null;

        if ($position->uses_rank) {
            if (! $rankId) {
                throw ValidationException::withMessages([
                    'teacher_rank_id' => 'กรุณาเลือกอันดับของตำแหน่งครู',
                ]);
            }

            $rank = TeacherRank::query()
                ->whereKey($rankId)
                ->where('is_active', true)
                ->first();

            if (! $rank) {
                throw ValidationException::withMessages([
                    'teacher_rank_id' => 'อันดับที่เลือกไม่ถูกต้องหรือปิดใช้งานแล้ว',
                ]);
            }
        }

        return [
            'teacher_position_id' => $position->id,
            'teacher_rank_id' => $rank?->id,
            'position' => $this->canonicalLabel($position, $rank),
        ];
    }

    public function canonicalLabel(
        TeacherPosition $position,
        ?TeacherRank $rank
    ): string {
        if ($position->uses_rank && $rank) {
            return trim($position->name_th . ' ' . $rank->rank_name);
        }

        return $position->name_th;
    }
}
