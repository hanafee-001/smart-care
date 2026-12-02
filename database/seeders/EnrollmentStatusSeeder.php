<?php

namespace Database\Seeders;

use App\Models\EnrollmentStatus;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class EnrollmentStatusSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        $items = [
            [
                'code' => 'studying',
                'name_th' => 'กำลังเรียน',
                'name_en' => 'Studying',
                'color' => 'green',
                'sort_order' => 1,
            ],
            [
                'code' => 'completed',
                'name_th' => 'เรียนจบ',
                'name_en' => 'Completed',
                'color' => 'blue',
                'sort_order' => 2,
            ],
            [
                'code' => 'dropped',
                'name_th' => 'ถอนรายวิชา',
                'name_en' => 'Dropped',
                'color' => 'yellow',
                'sort_order' => 3,
            ],
            [
                'code' => 'cancelled',
                'name_th' => 'ยกเลิก',
                'name_en' => 'Cancelled',
                'color' => 'red',
                'sort_order' => 4,
            ],
            [
                'code' => 'inactive',
                'name_th' => 'ปิดใช้งาน',
                'name_en' => 'Inactive',
                'color' => 'slate',
                'sort_order' => 5,
            ],
        ];

        foreach ($items as $item) {
            EnrollmentStatus::updateOrCreate(
                ['code' => $item['code']],
                $item
            );
        }
    }
}
