<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\EducationLevel;
use App\Models\Subject;
use App\Support\SubjectCode;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class SubjectsCurriculum2567Seeder extends Seeder
{
    public function run(): void
    {
        $departmentsByCode = Department::query()
            ->pluck('id', 'code')
            ->map(fn($id) => (int) $id)
            ->all();

        $educationLevels = collect(
            config('smartcare.subjects.education_levels', [])
        )
            ->mapWithKeys(function ($item, $code) {
                $configuredId = (int) ($item['id'] ?? 0);

                if (
                    $configuredId > 0
                    && EducationLevel::whereKey($configuredId)->exists()
                ) {
                    return [(string) $code => $configuredId];
                }

                $label = $item['label'] ?? null;

                $resolvedId = EducationLevel::query()
                    ->where('short_name_th', $label)
                    ->orWhere(
                        'short_name_th',
                        rtrim((string) $label, '.')
                    )
                    ->value('id');

                return [(string) $code => (int) $resolvedId];
            })
            ->all();

        $subjects = $this->subjects();

        $created = 0;
        $updated = 0;
        $unchanged = 0;

        DB::transaction(function () use (
            $subjects,
            $departmentsByCode,
            $educationLevels,
            &$created,
            &$updated,
            &$unchanged
        ) {
            foreach ($subjects as $row) {
                $analysis = SubjectCode::parse(
                    $row['subject_code']
                );

                if (
                    ! $analysis['is_valid']
                    || ! $analysis['curriculum_section']
                ) {
                    throw new RuntimeException(
                        "วิเคราะห์รหัสวิชา {$row['subject_code']} ไม่สำเร็จ"
                    );
                }

                $departmentCode =
                    $analysis['suggested_department_code'];

                $departmentId =
                    $departmentsByCode[$departmentCode] ?? null;

                if (! $departmentId) {
                    throw new RuntimeException(
                        "ไม่พบแผนกรหัส {$departmentCode} "
                            . "สำหรับวิชา {$row['subject_code']}"
                    );
                }

                $educationLevelId =
                    $educationLevels[$analysis['education_level_code']] ?? null;

                if (! $educationLevelId) {
                    throw new RuntimeException(
                        "ไม่พบระดับการศึกษาสำหรับวิชา "
                            . $row['subject_code']
                    );
                }

                $payload = [
                    'department_id' => $departmentId,
                    'education_level_id' => $educationLevelId,
                    'name_th' => $row['name_th'],
                    'theory_hours' => $row['theory_hours'],
                    'practice_hours' => $row['practice_hours'],
                    'credit' => $row['credit'],
                    'subject_type' =>
                    $analysis['curriculum_section'],
                    'is_general' =>
                    $analysis['is_shared_subject'],
                    'allow_cross_department' => true,
                    'status' => 'active',
                ];

                $subject = Subject::query()
                    ->where(
                        'subject_code',
                        $row['subject_code']
                    )
                    ->first();

                if (! $subject) {
                    Subject::create(array_merge(
                        [
                            'subject_code' => $row['subject_code'],
                        ],
                        $payload
                    ));

                    $created++;

                    continue;
                }

                $subject->fill($payload);

                if (! $subject->isDirty()) {
                    $unchanged++;

                    continue;
                }

                /*
                 * save() เป็น UPDATE ที่ record เดิม จึงรักษา
                 * subjects.id และ Foreign Key จากโมดูลอื่นทั้งหมด
                 */
                $subject->save();
                $updated++;
            }
        });

        $this->command?->info(
            "รายวิชาหลักสูตร 2567: เพิ่มใหม่ {$created}, "
                . "อัปเดต {$updated}, ไม่เปลี่ยนแปลง {$unchanged}"
        );
    }

    private function subjects(): array
    {
        return [
            ['subject_code' => '20000-1101', 'name_th' => 'ภาษาไทยเพื่อการสื่อสาร', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1103', 'name_th' => 'ภาษาไทยธุรกิจ', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1104', 'name_th' => 'การใช้ภาษาไทยในยุคดิจิทัล', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1105', 'name_th' => 'การใช้ภาษาไทยเชิงสร้างสรรค์', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1201', 'name_th' => 'ภาษาอังกฤษเพื่อการสื่อสาร', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1203', 'name_th' => 'การฟังและการพูดภาษาอังกฤษ', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1204', 'name_th' => 'ภาษาอังกฤษสถานประกอบการ', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1205', 'name_th' => 'ภาษาอังกฤษอินเทอร์เน็ต', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1210', 'name_th' => 'ภาษาอังกฤษเพื่องานครัวอาหารไทย', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1215', 'name_th' => 'ภาษาอังกฤษเพื่องานคหกรรม', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1219', 'name_th' => 'ภาษาอังกฤษเพื่องานธุรกิจ', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1222', 'name_th' => 'ภาษาจีนเพื่อการสื่อสารในชีวิตประจำวัน', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1301', 'name_th' => 'วิทยาศาสตร์พื้นฐานอาชีพ', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20000-1303', 'name_th' => 'วิทยาศาสตร์เพื่ออาชีพธุรกิจและบริการ', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20000-1401', 'name_th' => 'คณิตศาสตร์พื้นฐานอาชีพ', 'theory_hours' => 2, 'practice_hours' => 0, 'credit' => 2],
            ['subject_code' => '20000-1404', 'name_th' => 'คณิตศาสตร์ธุรกิจและบริการ', 'theory_hours' => 2, 'practice_hours' => 0, 'credit' => 2],
            ['subject_code' => '20000-1501', 'name_th' => 'หน้าที่พลเมืองและศีลธรรม', 'theory_hours' => 2, 'practice_hours' => 0, 'credit' => 2],
            ['subject_code' => '20000-1502', 'name_th' => 'ประวัติศาสตร์ชาติไทย', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-1601', 'name_th' => 'ทักษะการดำรงชีวิตเพื่อพัฒนาสุขภาวะ', 'theory_hours' => 2, 'practice_hours' => 0, 'credit' => 2],
            ['subject_code' => '20000-1602', 'name_th' => 'เพศวิถีศึกษา', 'theory_hours' => 1, 'practice_hours' => 0, 'credit' => 1],
            ['subject_code' => '20000-1603', 'name_th' => 'พลศึกษาเพื่อพัฒนาสุขภาพ', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '20000-2001', 'name_th' => 'กิจกรรมลูกเสือวิสามัญ 1', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 0],
            ['subject_code' => '20000-2002', 'name_th' => 'กิจกรรมลูกเสือวิสามัญ 2', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 0],
            ['subject_code' => '20000-2003', 'name_th' => 'กิจกรรมเสริมสร้างสุจริต จิตอาสา', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 0],
            ['subject_code' => '20000-2007', 'name_th' => 'กิจกรรมในสถานประกอบการ 1', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 0],
            ['subject_code' => '20000-2009', 'name_th' => 'กิจกรรมในสถานประกอบการ 3', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 0],
            ['subject_code' => '20001-1001', 'name_th' => 'สุขภาพความปลอดภัยและสิ่งแวดล้อม', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20001-1002', 'name_th' => 'การพัฒนาอย่างยั่งยืน', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20001-1003', 'name_th' => 'ธุรกิจเบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20001-1004', 'name_th' => 'กฎหมายแรงงาน', 'theory_hours' => 1, 'practice_hours' => 0, 'credit' => 1],
            ['subject_code' => '20001-1005', 'name_th' => 'การใช้เทคโนโลยีดิจิทัลเพื่ออาชีพ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20200-1001', 'name_th' => 'การเงินและการลงทุนเบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20200-1002', 'name_th' => 'การขายและการตลาดเบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20200-1003', 'name_th' => 'การบัญชีเบื้องต้น', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20200-1004', 'name_th' => 'พิมพ์ไทยดิจิทัล', 'theory_hours' => 0, 'practice_hours' => 4, 'credit' => 2],
            ['subject_code' => '20200-1005', 'name_th' => 'พิมพ์อังกฤษเบื้องต้น', 'theory_hours' => 0, 'practice_hours' => 4, 'credit' => 2],
            ['subject_code' => '20200-1006', 'name_th' => 'กฎหมายพาณิชย์', 'theory_hours' => 2, 'practice_hours' => 0, 'credit' => 2],
            ['subject_code' => '20200-1007', 'name_th' => 'เศรษฐศาสตร์เบื้องต้น', 'theory_hours' => 2, 'practice_hours' => 0, 'credit' => 2],
            ['subject_code' => '20201-2002', 'name_th' => 'การบัญชีธุรกิจซื้อขายสินค้า 2', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20201-2006', 'name_th' => 'การกระทบยอดธนาคารและบัญชีเดี่ยว', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20201-2007', 'name_th' => 'การบัญชีเกี่ยวกับภาษี', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20201-2008', 'name_th' => 'การบัญชีห้างหุ้นส่วน', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20201-2012', 'name_th' => 'การประยุกต์โปรแกรมตารางงานเพื่อสารสนเทศทางบัญชี', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20201-2014', 'name_th' => 'การบัญชีปฏิบัติการภาษาอังกฤษ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20201-2021', 'name_th' => 'โครงงานด้านบัญชี 1', 'theory_hours' => 0, 'practice_hours' => 6, 'credit' => 2],
            ['subject_code' => '20202-2001', 'name_th' => 'การขายออนไลน์', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20202-2002', 'name_th' => 'การหาข้อมูลการตลาด', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20202-2003', 'name_th' => 'การจัดจำหน่ายสินค้าและบริการ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20202-2004', 'name_th' => 'การขายตรง', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20202-2007', 'name_th' => 'การบรรจุภัณฑ์ยุคใหม่', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20202-2009', 'name_th' => 'การส่งเสริมการตลาด', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20202-2010', 'name_th' => 'การจัดแสดงสินค้า', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20202-2013', 'name_th' => 'การจัดการผลิตภัณฑ์ท้องถิ่น', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20202-2016', 'name_th' => 'การบริการลูกค้า', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20202-2021', 'name_th' => 'ปัญญาประดิษฐ์สำหรับการตลาด', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20202-2101', 'name_th' => 'การจัดซื้อเบื้องต้น', 'theory_hours' => 2, 'practice_hours' => 0, 'credit' => 2],
            ['subject_code' => '20204-2102', 'name_th' => 'โปรแกรมประมวลผลคำ', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20211-2005', 'name_th' => 'การสร้างความสัมพันธ์กับลูกค้า', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20211-2011', 'name_th' => 'งานจัดการสินค้าและการให้บริการในธุรกิจค้าปลีกสมัยใหม่', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20211-2013', 'name_th' => 'งานป้องกันการสูญเสียของสินค้าในธุรกิจค้าปลีกสมัยใหม่', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20211-2014', 'name_th' => 'ลูกค้าสัมพันธ์ในงานธุรกิจค้าปลีก', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20211-2019', 'name_th' => 'การจัดแสดงสินค้าในธุรกิจค้าปลีก', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20211-2021', 'name_th' => 'การค้าปลีกออนไลน์', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '20211-2022', 'name_th' => 'เทคนิคการขายในธุรกิจค้าปลีก', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20216-2002', 'name_th' => 'ศิลปะการต้อนรับและการให้บริการในงานสำนักงาน', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20216-2005', 'name_th' => 'งานบุคลากรในสำนักงาน', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20216-2008', 'name_th' => 'งานสำนักงานเชิงปฏิบัติการ', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20216-2011', 'name_th' => 'การบริหารเวลาในงานสำนักงาน', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20216-2017', 'name_th' => 'การจัดเก็บเอกสาร', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '20216-2019', 'name_th' => 'กฎหมายพาณิชย์', 'theory_hours' => 2, 'practice_hours' => 0, 'credit' => 2],
            ['subject_code' => '20400-1006', 'name_th' => 'การตัดเย็บเพื่องานคหกรรม', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20400-1007', 'name_th' => 'หลักการทางวิชาชีพคหกรรมศาสตร์', 'theory_hours' => 2, 'practice_hours' => 0, 'credit' => 2],
            ['subject_code' => '20400-1008', 'name_th' => 'หลักการประกอบอาหาร', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20406-2001', 'name_th' => 'การจัดดอกไม้', 'theory_hours' => 1, 'practice_hours' => 3, 'credit' => 2],
            ['subject_code' => '20406-2002', 'name_th' => 'การจัดดอกไม้แบบสร้างสรรค์', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20406-2006', 'name_th' => 'พื้นฐานงานประดิษฐ์', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20406-2007', 'name_th' => 'งานดอกไม้สด', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20406-2010', 'name_th' => 'เย็บ ปัก ถัก', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20406-2012', 'name_th' => 'งานบายศรี', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20406-2013', 'name_th' => 'ดอกไม้ประดิษฐ์', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20406-2017', 'name_th' => 'ตุ๊กตา', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '20406-2304', 'name_th' => 'การจัดตกแต่งสถานที่', 'theory_hours' => 1, 'practice_hours' => 3, 'credit' => 2],
            ['subject_code' => '21500-1003', 'name_th' => 'การประกอบอาหาร', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '21504-2001', 'name_th' => 'อาหารไทยเบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '21504-2002', 'name_th' => 'ขนมไทยเบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '21504-2003', 'name_th' => 'อาหารว่าง', 'theory_hours' => 0, 'practice_hours' => 4, 'credit' => 2],
            ['subject_code' => '21504-2004', 'name_th' => 'อาหารเพื่อการจัดเลี้ยง', 'theory_hours' => 0, 'practice_hours' => 6, 'credit' => 2],
            ['subject_code' => '21504-2006', 'name_th' => 'อาหารจานเดียวและอาหารชุด', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '21504-2007', 'name_th' => 'อาหารประเภทสำรับน้าพริกและเครื่องจิ้ม', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '21504-2010', 'name_th' => 'การถนอมอาหารเบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '21504-2012', 'name_th' => 'ศิลปการจัดตกแต่งอาหาร', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '21504-2034', 'name_th' => 'อาหารอาเซียน', 'theory_hours' => 1, 'practice_hours' => 3, 'credit' => 2],
            ['subject_code' => '21804-2009', 'name_th' => 'เสื้อเพื่อการค้า', 'theory_hours' => 1, 'practice_hours' => 6, 'credit' => 3],
            ['subject_code' => '21804-2019', 'name_th' => 'ชุดทางานสตรี', 'theory_hours' => 1, 'practice_hours' => 6, 'credit' => 3],
            ['subject_code' => '21804-2021', 'name_th' => 'ธุรกิจการดัดแปลงและซ่อมแซมเสื้อผ้า', 'theory_hours' => 1, 'practice_hours' => 3, 'credit' => 2],
            ['subject_code' => '21906-2011', 'name_th' => 'การประยุกต์ใช้เทคโนโลยีปัญญาประดิษฐ์ในงานอาชีพ', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '21910-1003', 'name_th' => 'การเขียนโปรแกรมคอมพิวเตอร์เบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '21910-2001', 'name_th' => 'ระบบปฏิบัติการคอมพิวเตอร์', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '21910-2003', 'name_th' => 'องค์ประกอบศิลป์สำหรับงานกราฟิก', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '21910-2004', 'name_th' => 'โปรแกรมประมวลผลคำ', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '21910-2005', 'name_th' => 'โปรแกรมตารางคำนวณ', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '21910-2006', 'name_th' => 'โปรแกรมนำเสนอ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '21910-2009', 'name_th' => 'คณิตศาสตร์คอมพิวเตอร์', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '21910-2016', 'name_th' => 'การสร้างเว็บไซต์สำหรับธุรกิจดิจิทัล', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '21910-2018', 'name_th' => 'คอมพิวเตอร์และการบำรุงรักษา', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '21910-2021', 'name_th' => 'สื่อโมชันกราฟิก', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30000-1101', 'name_th' => 'ทักษะภาษาไทยเพื่อการสื่อสารในงานอาชีพ', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '30000-1201', 'name_th' => 'ภาษาอังกฤษสำหรับงานอาชีพ', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '30000-1207', 'name_th' => 'ภาษาอังกฤษสำหรับงานโรงแรม', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '30000-1214', 'name_th' => 'ภาษาอังกฤษสำหรับงานบริการอาหารและเครื่องดื่ม', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '30000-1215', 'name_th' => 'ภาษาอังกฤษสำหรับการปฏิบัติงานครัวอาหารไทย', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '30000-1220', 'name_th' => 'ภาษาและวัฒนธรรมจีน', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '30000-1221', 'name_th' => 'การสนทนาภาษาจีนสำหรับการทำงาน', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '30000-1301', 'name_th' => 'วิทยาศาสตร์งานอาชีพธุรกิจและบริการ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30000-1401', 'name_th' => 'คณิตศาสตร์และสถิติเพื่องานอาชีพ', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30000-1501', 'name_th' => 'สังคมไทยในยุคดิจิทัล', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '30000-1604', 'name_th' => 'นันทนาการเพื่อพัฒนาคุณภาพชีวิต', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 1],
            ['subject_code' => '30000-2001', 'name_th' => 'กิจกรรมเสริมสร้างสุจริต จิตอาสา', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 0],
            ['subject_code' => '30000-2005', 'name_th' => 'กิจกรรมในสถานประกอบการ 1', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 0],
            ['subject_code' => '30000-2006', 'name_th' => 'กิจกรรมในสถานประกอบการ 2', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 0],
            ['subject_code' => '30000-2011', 'name_th' => 'กิจกรรมอาชีวะยุคใหม่ ใส่ใจภัยพิบัติ', 'theory_hours' => 0, 'practice_hours' => 2, 'credit' => 0],
            ['subject_code' => '30001-1001', 'name_th' => 'การเป็นผู้ประกอบการ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30001-1002', 'name_th' => 'องค์การและการบริหารงานคุณภาพ', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30001-1003', 'name_th' => 'การประยุกต์ใช้เทคโนโลยีดิจิทัลในอาชีพ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30200-0001', 'name_th' => 'การบัญชีเบื้องต้น', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30200-0002', 'name_th' => 'การตลาดเบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '30200-0003', 'name_th' => 'ธุรกิจเบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '30200-0006', 'name_th' => 'คอมพิวเตอร์และสารสนเทศเพื่องานอาชีพ', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '30200-1001', 'name_th' => 'กฎหมายธุรกิจ', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30200-1002', 'name_th' => 'หลักการตลาด', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30200-1003', 'name_th' => 'หลักเศรษฐศาสตร์', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30201-0001', 'name_th' => 'การบัญชีธุรกิจซื้อขายสินค้า', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '30201-2005', 'name_th' => 'การบัญชีภาษีอากร', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '30201-2006', 'name_th' => 'โปรแกรมสำเร็จรูปเพื่องานบัญชี', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '30201-2008', 'name_th' => 'การบัญชีชั้นสูง 2', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '30201-2009', 'name_th' => 'ระบบบัญชี', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30201-2012', 'name_th' => 'การวางแผนและควบคุมโดยงบประมาณ', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30201-2016', 'name_th' => 'สัมมนาเชิงปฏิบัติการวิชาชีพบัญชี', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '30201-2017', 'name_th' => 'การบัญชีสำหรับธุรกิจขนาดกลางและขนาดย่อม', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '30201-2018', 'name_th' => 'การบัญชีการเงิน', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '30201-2021', 'name_th' => 'โครงงานด้านบัญชี 1', 'theory_hours' => 0, 'practice_hours' => 6, 'credit' => 2],
            ['subject_code' => '30202-0001', 'name_th' => 'การตลาดพื้นฐาน', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30202-0002', 'name_th' => 'ข้อมูลและสารสนเทศทางการตลาด', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30202-2001', 'name_th' => 'พฤติกรรมผู้บริโภค', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30202-2007', 'name_th' => 'การจัดจำหน่ายทางการตลาด', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30202-2009', 'name_th' => 'การสื่อสารการตลาดเชิงบูรณาการ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30202-2010', 'name_th' => 'การจัดการการขาย', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30202-2012', 'name_th' => 'การตลาดบริการ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30202-2022', 'name_th' => 'การจัดการลูกค้ายุคดิจิทัล', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30202-2025', 'name_th' => 'โครงงานด้านการตลาด 1', 'theory_hours' => 0, 'practice_hours' => 6, 'credit' => 2],
            ['subject_code' => '30202-2032', 'name_th' => 'การเจรจาต่อรองเชิงกลยุทธ์', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30211-0001', 'name_th' => 'มาตรฐานการปฏิบัติงานธุรกิจค้าปลีกเบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '30211-2001', 'name_th' => 'หลักการจัดการธุรกิจค้าปลีก', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30211-2006', 'name_th' => 'การจัดการสินค้าและบริการในธุรกิจค้าปลีก', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30211-2007', 'name_th' => 'การจัดการความปลอดภัยและความเสี่ยง', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30211-2011', 'name_th' => 'หลักการบริหารสินค้าและบริการในธุรกิจค้าปลีกสมัยใหม่', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30211-2012', 'name_th' => 'การบริหารงานจัดแสดงและเติมเต็มสินค้าในธุรกิจค้าปลีกสมัยใหม่', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30211-2013', 'name_th' => 'การบริหารงานป้องกันการสูญเสียในธุรกิจค้าปลีกสมัยใหม่', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30212-0001', 'name_th' => 'ภาษาอังกฤษเตรียมความพร้อมการปฏิบัติงาน', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30212-2004', 'name_th' => 'ภาษาอังกฤษปฏิบัติงานนักจัดประชุมสัมมนา', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30212-2005', 'name_th' => 'ภาษาอังกฤษปฏิบัติงานเลขานุการ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30212-2007', 'name_th' => 'ภาษาอังกฤษโลจิสติกส์', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30212-2011', 'name_th' => 'ภาษาอังกฤษธุรกิจเรือสำราญ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30212-2014', 'name_th' => 'ภาษาจีนเพื่อการสื่อสารในการปฏิบัติงานอาชีพ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30212-2018', 'name_th' => 'โครงงานด้านภาษาและการจัดการธุรกิจระหว่างประเทศ 1', 'theory_hours' => 0, 'practice_hours' => 6, 'credit' => 2],
            ['subject_code' => '30215-2001', 'name_th' => 'องค์การและการจัดการสมัยใหม่', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30215-2002', 'name_th' => 'การจัดการทรัพยากรมนุษย์', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30215-2003', 'name_th' => 'การสื่อสารทางธุรกิจ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30215-2007', 'name_th' => 'ระบบสารสนเทศเพื่อการจัดการ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30215-2026', 'name_th' => 'เทคนิคการสรรหาและคัดเลือกทรัพยากรมนุษย์', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '30215-2027', 'name_th' => 'การบริหารค่าตอบแทน', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30215-2028', 'name_th' => 'แรงงานสัมพันธ์และการประกันสังคม', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30215-2034', 'name_th' => 'จรรยาบรรณในการปฏิบัติงานวิชาชีพ', 'theory_hours' => 3, 'practice_hours' => 0, 'credit' => 3],
            ['subject_code' => '30216-0001', 'name_th' => 'พิมพ์ไทย-อังกฤษดิจิทัล', 'theory_hours' => 0, 'practice_hours' => 4, 'credit' => 2],
            ['subject_code' => '30216-2002', 'name_th' => 'ธุรการสำนักงาน', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31500-1001', 'name_th' => 'กฎหมายทั่วไปในงานอาชีพการประกอบและบริการอาหาร', 'theory_hours' => 1, 'practice_hours' => 0, 'credit' => 1],
            ['subject_code' => '31504-0001', 'name_th' => 'การจัดการวัตถุดิบและอุปกรณ์ในงานครัว', 'theory_hours' => 2, 'practice_hours' => 3, 'credit' => 3],
            ['subject_code' => '31504-0002', 'name_th' => 'การประกอบอาหารเบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '31504-0003', 'name_th' => 'สุขาภิบาลและความปลอดภัยในงานอาหาร', 'theory_hours' => 2, 'practice_hours' => 3, 'credit' => 3],
            ['subject_code' => '31504-2001', 'name_th' => 'การบริหารบุคลากรเพื่อปฏิบัติในงานครัว', 'theory_hours' => 2, 'practice_hours' => 3, 'credit' => 3],
            ['subject_code' => '31504-2002', 'name_th' => 'การจัดการธุรกิจอาหารในยุคดิจิทัล', 'theory_hours' => 2, 'practice_hours' => 3, 'credit' => 3],
            ['subject_code' => '31504-2005', 'name_th' => 'ขนมไทย', 'theory_hours' => 2, 'practice_hours' => 3, 'credit' => 3],
            ['subject_code' => '31504-2007', 'name_th' => 'การแปรรูปอาหาร', 'theory_hours' => 2, 'practice_hours' => 3, 'credit' => 3],
            ['subject_code' => '31504-2009', 'name_th' => 'เทคนิคการสัมมนาและการนำเสนอผลงาน', 'theory_hours' => 2, 'practice_hours' => 3, 'credit' => 3],
            ['subject_code' => '31504-2011', 'name_th' => 'ครัว ภัตตาคาร และเครื่องใช้ในงานอาหาร', 'theory_hours' => 1, 'practice_hours' => 6, 'credit' => 3],
            ['subject_code' => '31504-2013', 'name_th' => 'อาหารกับวัฒนธรรม', 'theory_hours' => 2, 'practice_hours' => 3, 'credit' => 3],
            ['subject_code' => '31504-2017', 'name_th' => 'อาหารนานาชาติ', 'theory_hours' => 2, 'practice_hours' => 3, 'credit' => 3],
            ['subject_code' => '31800-1005', 'name_th' => 'วิวัฒนาการสิ่งทอและเครื่องแต่งกาย', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '31800-1006', 'name_th' => 'การวิเคราะห์แนวโน้มแฟชั่น', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '31802-2009', 'name_th' => 'เทคนิคการทำบาติกและมัดย้อม', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31804-0002', 'name_th' => 'การใช้และการบำรุงรักษาจักร', 'theory_hours' => 1, 'practice_hours' => 3, 'credit' => 2],
            ['subject_code' => '31804-0003', 'name_th' => 'การออกแบบเสื้อผ้าเบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 2, 'credit' => 2],
            ['subject_code' => '31804-0004', 'name_th' => 'เสื้อผ้าสตรีเบื้องต้น', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '31804-2001', 'name_th' => 'วัสดุในการผลิตเสื้อผ้าแฟชั่น', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '31804-2002', 'name_th' => 'เทคนิคการออกแบบแฟชั่นและเครื่องแต่งกาย', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '31804-2003', 'name_th' => 'เทคนิคการทำแพทเทิร์นและตัดเย็บเสื้อผ้าสตรี', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '31804-2005', 'name_th' => 'เทคนิคการนำเสนอผลงานการออกแบบแฟชั่นและเครื่องแต่งกาย', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '31804-2006', 'name_th' => 'การจัดแสดงเสื้อผ้าแฟชั่น', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '31804-2012', 'name_th' => 'เทคนิคการตัดเย็บเสื้อเพื่อการค้า', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '31804-2023', 'name_th' => 'โครงงานด้านพัฒนาสมรรถนะวิชาชีพแฟชั่น 1', 'theory_hours' => 0, 'practice_hours' => 6, 'credit' => 2],
            ['subject_code' => '31905-2010', 'name_th' => 'การผลิตเกมคอมพิวเตอร์', 'theory_hours' => 1, 'practice_hours' => 4, 'credit' => 3],
            ['subject_code' => '31910-0002', 'name_th' => 'องค์ประกอบศิลป์สำหรับงานกราฟิก', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31910-0003', 'name_th' => 'การสร้างเว็บไซต์', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31910-0004', 'name_th' => 'การเขียนโปรแกรมคอมพิวเตอร์', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31910-1001', 'name_th' => 'กฎหมายในงานอาชีพธุรกิจดิจิทัลและพาณิชอิเล็กทรอนิกส์', 'theory_hours' => 1, 'practice_hours' => 0, 'credit' => 1],
            ['subject_code' => '31910-2002', 'name_th' => 'ระบบจัดการฐานข้อมูล', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31910-2003', 'name_th' => 'วิเคราะห์และออกแบบระบบเชิงวัตถุ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31910-2004', 'name_th' => 'หลักการคิดเชิงออกแบบและนวัตกรรมธุรกิจดิจิทัล', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31910-2008', 'name_th' => 'การประยุกต์ AI สำหรับงานธุรกิจ', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31910-2013', 'name_th' => 'การประมวลผลแบบคลาวด์', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31910-2018', 'name_th' => 'การผลิตสื่อมัลติมีเดียสำหรับธุรกิจดิจิทัล', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31910-2022', 'name_th' => 'การพัฒนาโปรแกรมบนอุปกรณ์เคลื่อนที่แบบพกพา', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31910-2027', 'name_th' => 'การพัฒนาระบบพาณิชย์อิเล็กทรอนิกส์', 'theory_hours' => 2, 'practice_hours' => 2, 'credit' => 3],
            ['subject_code' => '31910-2029', 'name_th' => 'โครงงานด้านเทคโนโลยีธุรกิจดิจิทัล', 'theory_hours' => 0, 'practice_hours' => 12, 'credit' => 4],
        ];
    }
}
