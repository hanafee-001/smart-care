<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\Program;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DepartmentProgramSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        $vocationalLevelId = 1;      // ปวช.
        $highVocationalLevelId = 2;  // ปวส.

        $departments = [
            [
                'code' => '201',
                'name_th' => 'การบัญชี',
                'short_name_th' => 'บช.',
                'name_en' => 'Accounting',
                'short_name_en' => 'ACC',
                'programs' => [
                    ['education_level_id' => $vocationalLevelId, 'code' => '20201'],
                    ['education_level_id' => $highVocationalLevelId, 'code' => '30201'],
                ],
            ],
            [
                'code' => '202',
                'name_th' => 'การตลาด',
                'short_name_th' => 'ตลาด',
                'name_en' => 'Marketing',
                'short_name_en' => 'MKT',
                'programs' => [
                    ['education_level_id' => $vocationalLevelId, 'code' => '20202'],
                    ['education_level_id' => $highVocationalLevelId, 'code' => '30202'],
                ],
            ],
            [
                'code' => '203',
                'name_th' => 'การจัดการ',
                'short_name_th' => 'จัดการ',
                'name_en' => 'Management',
                'short_name_en' => 'MGT',
                'programs' => [
                    ['education_level_id' => $vocationalLevelId, 'code' => '20203'],
                    ['education_level_id' => $highVocationalLevelId, 'code' => '30203'],
                ],
            ],
            [
                'code' => '204',
                'name_th' => 'การจัดการธุรกิจค้าปลีก',
                'short_name_th' => 'ค้าปลีก',
                'name_en' => 'Retail Business Management',
                'short_name_en' => 'RTM',
                'programs' => [
                    ['education_level_id' => $vocationalLevelId, 'code' => '20204'],
                    ['education_level_id' => $highVocationalLevelId, 'code' => '30204'],
                ],
            ],
            [
                'code' => '910',
                'name_th' => 'เทคโนโลยีธุรกิจดิจิทัล',
                'short_name_th' => 'ทธด.',
                'name_en' => 'Digital Business Technology',
                'short_name_en' => 'DBT',
                'programs' => [
                    ['education_level_id' => $vocationalLevelId, 'code' => '21910'],
                    ['education_level_id' => $highVocationalLevelId, 'code' => '31910'],
                ],
            ],
            [
                'code' => '212',
                'name_th' => 'ภาษาต่างประเทศธุรกิจ',
                'short_name_th' => 'ภธ.',
                'name_en' => 'Business Foreign Languages',
                'short_name_en' => 'BFL',
                'programs' => [
                    ['education_level_id' => $vocationalLevelId, 'code' => '20212'],
                    ['education_level_id' => $highVocationalLevelId, 'code' => '30212'],
                ],
            ],
            [
                'code' => '404',
                'name_th' => 'การบริการงานคหกรรมศาสตร์',
                'short_name_th' => 'คหกรรม',
                'name_en' => 'Home Economics Services',
                'short_name_en' => 'HEC',
                'programs' => [
                    ['education_level_id' => $vocationalLevelId, 'code' => '20404'],
                    ['education_level_id' => $highVocationalLevelId, 'code' => '30404'],
                ],
            ],
            [
                'code' => '407',
                'name_th' => 'อาหารและโภชนาการ',
                'short_name_th' => 'อาหาร',
                'name_en' => 'Food and Nutrition',
                'short_name_en' => 'FNU',
                'programs' => [
                    ['education_level_id' => $vocationalLevelId, 'code' => '20407'],
                    ['education_level_id' => $highVocationalLevelId, 'code' => '30407'],
                ],
            ],
            [
                'code' => '412',
                'name_th' => 'เทคโนโลยีแฟชั่นและเครื่องแต่งกาย',
                'short_name_th' => 'แฟชั่น',
                'name_en' => 'Fashion and Apparel Technology',
                'short_name_en' => 'FDT',
                'programs' => [
                    ['education_level_id' => $vocationalLevelId, 'code' => '20412'],
                    ['education_level_id' => $highVocationalLevelId, 'code' => '30412'],
                ],
            ],
            [
                'code' => '100',
                'name_th' => 'สามัญสัมพันธ์',
                'short_name_th' => 'สามัญ',
                'name_en' => 'General Education',
                'short_name_en' => 'GEN',
                'programs' => [],
            ],
        ];

        DB::transaction(function () use ($departments) {
            foreach ($departments as $item) {
                $department = Department::updateOrCreate(
                    ['code' => $item['code']],
                    [
                        'name_th' => $item['name_th'],
                        'short_name_th' => $item['short_name_th'],
                        'name_en' => $item['name_en'],
                        'short_name_en' => $item['short_name_en'],
                        'phone' => null,
                        'email' => null,
                        'is_active' => true,
                        'description' => null,
                    ]
                );

                foreach ($item['programs'] as $program) {
                    Program::updateOrCreate(
                        [
                            'department_id' => $department->id,
                            'education_level_id' => $program['education_level_id'],
                            'code' => $program['code'],
                        ],
                        [
                            'name_th' => $item['name_th'],
                            'short_name_th' => $item['short_name_th'],
                            'name_en' => $item['name_en'],
                            'short_name_en' => $item['short_name_en'],
                            'is_active' => true,
                            'description' => null,
                        ]
                    );
                }
            }
        });
    }
}
