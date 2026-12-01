<?php

namespace Database\Seeders;

use App\Models\ExecutivePosition;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class ExecutivePositionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run(): void
    {
        $positions = [

            [
                'code' => 'DIRECTOR',
                'name_th' => 'ผู้อำนวยการ',
                'name_en' => 'Director',
                'level' => 'director',
                'sort_order' => 1,
            ],

            [
                'code' => 'DEPUTY_DIRECTOR',
                'name_th' => 'รองผู้อำนวยการ',
                'name_en' => 'Deputy Director',
                'level' => 'deputy_director',
                'sort_order' => 2,
            ],
        ];

        foreach ($positions as $position) {

            ExecutivePosition::updateOrCreate(
                ['code' => $position['code']],
                $position + [
                    'is_active' => true,
                ]
            );
        }
    }
}
