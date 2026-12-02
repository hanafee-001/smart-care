<?php

namespace Database\Seeders;

use App\Models\Teacher;
use App\Models\TeacherPosition;
use App\Models\TeacherRank;
use App\Services\Teachers\LegacyTeacherPositionMapper;
use App\Services\Teachers\TeacherPositionService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class TeacherPositionStructureSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            TeacherPositionSeeder::class,
            TeacherRankSeeder::class,
        ]);

        $mapper = app(LegacyTeacherPositionMapper::class);
        $positionService = app(TeacherPositionService::class);
        $unknown = [];

        DB::transaction(function () use ($mapper, $positionService, &$unknown) {
            Teacher::query()
                ->whereNotNull('position_legacy')
                ->whereNull('teacher_position_id')
                ->orderBy('id')
                ->chunkById(100, function ($teachers) use ($mapper, $positionService, &$unknown) {
                    foreach ($teachers as $teacher) {
                        $mapping = $mapper->map($teacher->position_legacy);

                        if (! $mapping) {
                            $teacher->forceFill([
                                'teacher_position_id' => null,
                                'teacher_rank_id' => null,
                                'position' => $teacher->position_legacy,
                            ])->save();

                            $unknown[] = [
                                'teacher_id' => $teacher->id,
                                'position_legacy' => $teacher->position_legacy,
                            ];

                            continue;
                        }

                        $position = TeacherPosition::query()
                            ->where('code', $mapping['position_code'])
                            ->firstOrFail();

                        $rankId = null;

                        if ($mapping['rank_code']) {
                            $rankId = TeacherRank::query()
                                ->where('code', $mapping['rank_code'])
                                ->value('id');
                        }

                        $teacher->forceFill(
                            $positionService->resolveForSave($position->id, $rankId)
                        )->save();
                    }
                });
        });

        if ($unknown) {
            Log::warning('Unmapped legacy teacher positions', [
                'items' => $unknown,
            ]);

            if ($this->command) {
                $this->command->warn(
                    'พบตำแหน่งครูเดิมที่ยังจับคู่ไม่ได้ ' . count($unknown) . ' รายการ กรุณาตรวจสอบ laravel.log'
                );
            }
        } elseif ($this->command) {
            $this->command->info('จับคู่ตำแหน่งครูเดิมครบทุกคนแล้ว');
        }
    }
}
