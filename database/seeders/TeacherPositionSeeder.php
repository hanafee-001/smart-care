<?php

namespace Database\Seeders;

use App\Models\TeacherPosition;
use Illuminate\Database\Seeder;

class TeacherPositionSeeder extends Seeder
{
    public function run(): void
    {
        $positions = [
            [
                'code' => 'assistant_teacher',
                'name_th' => 'ครูผู้ช่วย',
                'employment_group' => 'civil_servant',
                'uses_rank' => false,
                'sort_order' => 10,
            ],
            [
                'code' => 'teacher',
                'name_th' => 'ครู',
                'employment_group' => 'civil_servant',
                'uses_rank' => true,
                'sort_order' => 20,
            ],
            [
                'code' => 'government_teacher',
                'name_th' => 'พนักงานราชการ (ครู)',
                'employment_group' => 'government_employee',
                'uses_rank' => false,
                'sort_order' => 30,
            ],
            [
                'code' => 'special_teacher',
                'name_th' => 'ครูพิเศษสอน',
                'employment_group' => 'temporary_employee',
                'uses_rank' => false,
                'sort_order' => 40,
            ],
        ];

        foreach ($positions as $position) {
            TeacherPosition::updateOrCreate(
                ['code' => $position['code']],
                $position + ['is_active' => true]
            );
        }
    }
}
