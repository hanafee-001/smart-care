<?php

namespace Database\Seeders;

use App\Models\EnrollmentType;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class EnrollmentTypeSeeder extends Seeder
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
                'code' => 'normal',
                'name_th' => 'ปกติ',
                'name_en' => 'Normal',
                'color' => 'blue',
                'sort_order' => 1,
            ],
            [
                'code' => 'repeat',
                'name_th' => 'เรียนซ้ำ',
                'name_en' => 'Repeat',
                'color' => 'yellow',
                'sort_order' => 2,
            ],
            [
                'code' => 'add',
                'name_th' => 'ลงเพิ่ม',
                'name_en' => 'Add',
                'color' => 'green',
                'sort_order' => 3,
            ],
            [
                'code' => 'transfer',
                'name_th' => 'ย้ายเข้า',
                'name_en' => 'Transfer',
                'color' => 'purple',
                'sort_order' => 4,
            ],
        ];

        foreach ($items as $item) {
            EnrollmentType::updateOrCreate(
                ['code' => $item['code']],
                $item
            );
        }
    }
}
