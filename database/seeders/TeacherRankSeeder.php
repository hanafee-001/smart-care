<?php

namespace Database\Seeders;

use App\Models\TeacherRank;
use Illuminate\Database\Seeder;

class TeacherRankSeeder extends Seeder
{
    public function run(): void
    {
        $ranks = [
            [
                'code' => 'k1',
                'rank_name' => 'คศ.1',
                'academic_standing' => null,
                'sort_order' => 10,
            ],
            [
                'code' => 'k2',
                'rank_name' => 'คศ.2',
                'academic_standing' => 'ครูชำนาญการ',
                'sort_order' => 20,
            ],
            [
                'code' => 'k3',
                'rank_name' => 'คศ.3',
                'academic_standing' => 'ครูชำนาญการพิเศษ',
                'sort_order' => 30,
            ],
            [
                'code' => 'k4',
                'rank_name' => 'คศ.4',
                'academic_standing' => 'ครูเชี่ยวชาญ',
                'sort_order' => 40,
            ],
        ];

        foreach ($ranks as $rank) {
            TeacherRank::updateOrCreate(
                ['code' => $rank['code']],
                $rank + ['is_active' => true]
            );
        }
    }
}
