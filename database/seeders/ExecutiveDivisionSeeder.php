<?php

namespace Database\Seeders;

use App\Models\ExecutiveDivision;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class ExecutiveDivisionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run(): void
    {
        $divisions = [
            [
                'code' => 'RESOURCE',
                'name_th' => 'ฝ่ายบริหารทรัพยากร',
                'short_name_th' => 'บริหารทรัพยากร',
                'name_en' => 'Resource Management',
                'sort_order' => 1,
            ],

            [
                'code' => 'STRATEGY',
                'name_th' => 'ฝ่ายยุทธศาสตร์และแผนงาน',
                'short_name_th' => 'ยุทธศาสตร์',
                'name_en' => 'Strategy and Planning',
                'sort_order' => 2,
            ],

            [
                'code' => 'STUDENT_AFFAIRS',
                'name_th' => 'ฝ่ายกิจการนักเรียน นักศึกษา',
                'short_name_th' => 'กิจการนักเรียน',
                'name_en' => 'Student Affairs',
                'sort_order' => 3,
            ],

            [
                'code' => 'ACADEMIC',
                'name_th' => 'ฝ่ายวิชาการ',
                'short_name_th' => 'วิชาการ',
                'name_en' => 'Academic Affairs',
                'sort_order' => 4,
            ],
        ];

        foreach ($divisions as $division) {

            ExecutiveDivision::updateOrCreate(
                ['code' => $division['code']],
                $division + [
                    'is_active' => true,
                ]
            );
        }
    }
}
