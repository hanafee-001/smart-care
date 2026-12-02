<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class NamePrefixSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        DB::table('name_prefixes')->insert([

            /*
            |--------------------------------------------------------------------------
            | ทั่วไป
            |--------------------------------------------------------------------------
            */

            [
                'name_th' => 'นาย',
                'short_name_th' => 'นาย',
                'gender' => 'male',
                'sort_order' => 1,
                'is_active' => true,
            ],

            [
                'name_th' => 'นาง',
                'short_name_th' => 'นาง',
                'gender' => 'female',
                'sort_order' => 2,
                'is_active' => true,
            ],

            [
                'name_th' => 'นางสาว',
                'short_name_th' => 'นางสาว',
                'gender' => 'female',
                'sort_order' => 3,
                'is_active' => true,
            ],

            /*
            |--------------------------------------------------------------------------
            | วิชาการ
            |--------------------------------------------------------------------------
            */

            [
                'name_th' => 'ดอกเตอร์',
                'short_name_th' => 'ดร.',
                'gender' => 'all',
                'sort_order' => 100,
                'is_active' => true,
            ],

            [
                'name_th' => 'ศาสตราจารย์',
                'short_name_th' => 'ศ.',
                'gender' => 'all',
                'sort_order' => 101,
                'is_active' => true,
            ],

            [
                'name_th' => 'รองศาสตราจารย์',
                'short_name_th' => 'รศ.',
                'gender' => 'all',
                'sort_order' => 102,
                'is_active' => true,
            ],

            [
                'name_th' => 'ผู้ช่วยศาสตราจารย์',
                'short_name_th' => 'ผศ.',
                'gender' => 'all',
                'sort_order' => 103,
                'is_active' => true,
            ],

            /*
|--------------------------------------------------------------------------
| ตำรวจ - ชั้นประทวน
|--------------------------------------------------------------------------
*/

            [
                'name_th' => 'สิบตำรวจตรี',
                'short_name_th' => 'ส.ต.ต.',
                'gender' => 'all',
                'sort_order' => 210,
                'is_active' => true,
            ],

            [
                'name_th' => 'สิบตำรวจโท',
                'short_name_th' => 'ส.ต.ท.',
                'gender' => 'all',
                'sort_order' => 211,
                'is_active' => true,
            ],

            [
                'name_th' => 'สิบตำรวจเอก',
                'short_name_th' => 'ส.ต.อ.',
                'gender' => 'all',
                'sort_order' => 212,
                'is_active' => true,
            ],

            [
                'name_th' => 'จ่าสิบตำรวจ',
                'short_name_th' => 'จ.ส.ต.',
                'gender' => 'all',
                'sort_order' => 213,
                'is_active' => true,
            ],

            [
                'name_th' => 'ดาบตำรวจ',
                'short_name_th' => 'ด.ต.',
                'gender' => 'all',
                'sort_order' => 214,
                'is_active' => true,
            ],

            [
                'name_th' => 'นายดาบตำรวจ',
                'short_name_th' => 'น.ต.',
                'gender' => 'all',
                'sort_order' => 215,
                'is_active' => true,
            ],

            /*
|--------------------------------------------------------------------------
| ตำรวจ - ชั้นสัญญาบัตร
|--------------------------------------------------------------------------
*/

            [
                'name_th' => 'ร้อยตำรวจตรี',
                'short_name_th' => 'ร.ต.ต.',
                'gender' => 'all',
                'sort_order' => 220,
                'is_active' => true,
            ],

            [
                'name_th' => 'ร้อยตำรวจโท',
                'short_name_th' => 'ร.ต.ท.',
                'gender' => 'all',
                'sort_order' => 221,
                'is_active' => true,
            ],

            [
                'name_th' => 'ร้อยตำรวจเอก',
                'short_name_th' => 'ร.ต.อ.',
                'gender' => 'all',
                'sort_order' => 222,
                'is_active' => true,
            ],

            [
                'name_th' => 'พันตำรวจตรี',
                'short_name_th' => 'พ.ต.ต.',
                'gender' => 'all',
                'sort_order' => 223,
                'is_active' => true,
            ],

            [
                'name_th' => 'พันตำรวจโท',
                'short_name_th' => 'พ.ต.ท.',
                'gender' => 'all',
                'sort_order' => 224,
                'is_active' => true,
            ],

            [
                'name_th' => 'พันตำรวจเอก',
                'short_name_th' => 'พ.ต.อ.',
                'gender' => 'all',
                'sort_order' => 225,
                'is_active' => true,
            ],

            [
                'name_th' => 'พลตำรวจตรี',
                'short_name_th' => 'พล.ต.ต.',
                'gender' => 'all',
                'sort_order' => 226,
                'is_active' => true,
            ],

            [
                'name_th' => 'พลตำรวจโท',
                'short_name_th' => 'พล.ต.ท.',
                'gender' => 'all',
                'sort_order' => 227,
                'is_active' => true,
            ],

            [
                'name_th' => 'พลตำรวจเอก',
                'short_name_th' => 'พล.ต.อ.',
                'gender' => 'all',
                'sort_order' => 228,
                'is_active' => true,
            ],

            /*
|--------------------------------------------------------------------------
| ทหารบก - ชั้นประทวน
|--------------------------------------------------------------------------
*/

            [
                'name_th' => 'สิบตรี',
                'short_name_th' => 'ส.ต.',
                'gender' => 'all',
                'sort_order' => 310,
                'is_active' => true,
            ],

            [
                'name_th' => 'สิบโท',
                'short_name_th' => 'ส.ท.',
                'gender' => 'all',
                'sort_order' => 311,
                'is_active' => true,
            ],

            [
                'name_th' => 'สิบเอก',
                'short_name_th' => 'ส.อ.',
                'gender' => 'all',
                'sort_order' => 312,
                'is_active' => true,
            ],

            [
                'name_th' => 'จ่าสิบตรี',
                'short_name_th' => 'จ.ส.ต.',
                'gender' => 'all',
                'sort_order' => 313,
                'is_active' => true,
            ],

            [
                'name_th' => 'จ่าสิบโท',
                'short_name_th' => 'จ.ส.ท.',
                'gender' => 'all',
                'sort_order' => 314,
                'is_active' => true,
            ],

            [
                'name_th' => 'จ่าสิบเอก',
                'short_name_th' => 'จ.ส.อ.',
                'gender' => 'all',
                'sort_order' => 315,
                'is_active' => true,
            ],

            [
                'name_th' => 'จ่าสิบเอกพิเศษ',
                'short_name_th' => 'จ.ส.อ.พ.',
                'gender' => 'all',
                'sort_order' => 316,
                'is_active' => true,
            ],

            /*
            |--------------------------------------------------------------------------
            | ทหารบก - ชั้นสัญญาบัตร
            |--------------------------------------------------------------------------
            */

            [
                'name_th' => 'ร้อยตรี',
                'short_name_th' => 'ร.ต.',
                'gender' => 'all',
                'sort_order' => 320,
                'is_active' => true,
            ],

            [
                'name_th' => 'ร้อยโท',
                'short_name_th' => 'ร.ท.',
                'gender' => 'all',
                'sort_order' => 321,
                'is_active' => true,
            ],

            [
                'name_th' => 'ร้อยเอก',
                'short_name_th' => 'ร.อ.',
                'gender' => 'all',
                'sort_order' => 322,
                'is_active' => true,
            ],

            [
                'name_th' => 'พันตรี',
                'short_name_th' => 'พ.ต.',
                'gender' => 'all',
                'sort_order' => 323,
                'is_active' => true,
            ],

            [
                'name_th' => 'พันโท',
                'short_name_th' => 'พ.ท.',
                'gender' => 'all',
                'sort_order' => 324,
                'is_active' => true,
            ],

            [
                'name_th' => 'พันเอก',
                'short_name_th' => 'พ.อ.',
                'gender' => 'all',
                'sort_order' => 325,
                'is_active' => true,
            ],

            [
                'name_th' => 'พลตรี',
                'short_name_th' => 'พล.ต.',
                'gender' => 'all',
                'sort_order' => 326,
                'is_active' => true,
            ],

            [
                'name_th' => 'พลโท',
                'short_name_th' => 'พล.ท.',
                'gender' => 'all',
                'sort_order' => 327,
                'is_active' => true,
            ],

            [
                'name_th' => 'พลเอก',
                'short_name_th' => 'พล.อ.',
                'gender' => 'all',
                'sort_order' => 328,
                'is_active' => true,
            ],

            /*
            |--------------------------------------------------------------------------
            | ทหารเรือ - ชั้นประทวน
            |--------------------------------------------------------------------------
            */

            [
                'name_th' => 'พันจ่าตรี',
                'short_name_th' => 'พ.จ.ต.',
                'gender' => 'all',
                'sort_order' => 410,
                'is_active' => true,
            ],

            [
                'name_th' => 'พันจ่าโท',
                'short_name_th' => 'พ.จ.ท.',
                'gender' => 'all',
                'sort_order' => 411,
                'is_active' => true,
            ],

            [
                'name_th' => 'พันจ่าเอก',
                'short_name_th' => 'พ.จ.อ.',
                'gender' => 'all',
                'sort_order' => 412,
                'is_active' => true,
            ],

            [
                'name_th' => 'พันจ่าเอกพิเศษ',
                'short_name_th' => 'พ.จ.อ.พ.',
                'gender' => 'all',
                'sort_order' => 413,
                'is_active' => true,
            ],

            /*
            |--------------------------------------------------------------------------
            | ทหารเรือ - ชั้นสัญญาบัตร
            |--------------------------------------------------------------------------
            */

            [
                'name_th' => 'เรือตรี',
                'short_name_th' => 'ร.ต.',
                'gender' => 'all',
                'sort_order' => 420,
                'is_active' => true,
            ],

            [
                'name_th' => 'เรือโท',
                'short_name_th' => 'ร.ท.',
                'gender' => 'all',
                'sort_order' => 421,
                'is_active' => true,
            ],

            [
                'name_th' => 'เรือเอก',
                'short_name_th' => 'ร.อ.',
                'gender' => 'all',
                'sort_order' => 422,
                'is_active' => true,
            ],

            [
                'name_th' => 'นาวาตรี',
                'short_name_th' => 'น.ต.',
                'gender' => 'all',
                'sort_order' => 423,
                'is_active' => true,
            ],

            [
                'name_th' => 'นาวาโท',
                'short_name_th' => 'น.ท.',
                'gender' => 'all',
                'sort_order' => 424,
                'is_active' => true,
            ],

            [
                'name_th' => 'นาวาเอก',
                'short_name_th' => 'น.อ.',
                'gender' => 'all',
                'sort_order' => 425,
                'is_active' => true,
            ],

            [
                'name_th' => 'พลเรือตรี',
                'short_name_th' => 'พล.ร.ต.',
                'gender' => 'all',
                'sort_order' => 426,
                'is_active' => true,
            ],

            [
                'name_th' => 'พลเรือโท',
                'short_name_th' => 'พล.ร.ท.',
                'gender' => 'all',
                'sort_order' => 427,
                'is_active' => true,
            ],

            [
                'name_th' => 'พลเรือเอก',
                'short_name_th' => 'พล.ร.อ.',
                'gender' => 'all',
                'sort_order' => 428,
                'is_active' => true,
            ],

            /*
            |--------------------------------------------------------------------------
            | ทหารอากาศ - ชั้นประทวน
            |--------------------------------------------------------------------------
            */

            [
                'name_th' => 'จ่าอากาศตรี',
                'short_name_th' => 'จ.ต.',
                'gender' => 'all',
                'sort_order' => 510,
                'is_active' => true,
            ],

            [
                'name_th' => 'จ่าอากาศโท',
                'short_name_th' => 'จ.ท.',
                'gender' => 'all',
                'sort_order' => 511,
                'is_active' => true,
            ],

            [
                'name_th' => 'จ่าอากาศเอก',
                'short_name_th' => 'จ.อ.',
                'gender' => 'all',
                'sort_order' => 512,
                'is_active' => true,
            ],

            [
                'name_th' => 'พันจ่าอากาศตรี',
                'short_name_th' => 'พ.อ.ต.',
                'gender' => 'all',
                'sort_order' => 513,
                'is_active' => true,
            ],

            [
                'name_th' => 'พันจ่าอากาศโท',
                'short_name_th' => 'พ.อ.ท.',
                'gender' => 'all',
                'sort_order' => 514,
                'is_active' => true,
            ],

            [
                'name_th' => 'พันจ่าอากาศเอก',
                'short_name_th' => 'พ.อ.อ.',
                'gender' => 'all',
                'sort_order' => 515,
                'is_active' => true,
            ],

            /*
            |--------------------------------------------------------------------------
            | ทหารอากาศ - ชั้นสัญญาบัตร
            |--------------------------------------------------------------------------
            */

            [
                'name_th' => 'เรืออากาศตรี',
                'short_name_th' => 'ร.ต.',
                'gender' => 'all',
                'sort_order' => 520,
                'is_active' => true,
            ],

            [
                'name_th' => 'เรืออากาศโท',
                'short_name_th' => 'ร.ท.',
                'gender' => 'all',
                'sort_order' => 521,
                'is_active' => true,
            ],

            [
                'name_th' => 'เรืออากาศเอก',
                'short_name_th' => 'ร.อ.',
                'gender' => 'all',
                'sort_order' => 522,
                'is_active' => true,
            ],

            [
                'name_th' => 'นาวาอากาศตรี',
                'short_name_th' => 'น.ต.',
                'gender' => 'all',
                'sort_order' => 523,
                'is_active' => true,
            ],

            [
                'name_th' => 'นาวาอากาศโท',
                'short_name_th' => 'น.ท.',
                'gender' => 'all',
                'sort_order' => 524,
                'is_active' => true,
            ],

            [
                'name_th' => 'นาวาอากาศเอก',
                'short_name_th' => 'น.อ.',
                'gender' => 'all',
                'sort_order' => 525,
                'is_active' => true,
            ],

            [
                'name_th' => 'พลอากาศตรี',
                'short_name_th' => 'พล.อ.ต.',
                'gender' => 'all',
                'sort_order' => 526,
                'is_active' => true,
            ],

            [
                'name_th' => 'พลอากาศโท',
                'short_name_th' => 'พล.อ.ท.',
                'gender' => 'all',
                'sort_order' => 527,
                'is_active' => true,
            ],

            [
                'name_th' => 'พลอากาศเอก',
                'short_name_th' => 'พล.อ.อ.',
                'gender' => 'all',
                'sort_order' => 528,
                'is_active' => true,
            ],

            /*
            |--------------------------------------------------------------------------
            | พระสงฆ์
            |--------------------------------------------------------------------------
            */

            [
                'name_th' => 'พระ',
                'short_name_th' => 'พระ',
                'gender' => 'male',
                'sort_order' => 400,
                'is_active' => true,
            ],

            [
                'name_th' => 'พระมหา',
                'short_name_th' => 'พระมหา',
                'gender' => 'male',
                'sort_order' => 401,
                'is_active' => true,
            ],

            /*
            |--------------------------------------------------------------------------
            | อื่น ๆ
            |--------------------------------------------------------------------------
            */

            [
                'name_th' => 'อื่น ๆ',
                'short_name_th' => 'อื่น ๆ',
                'gender' => 'all',
                'sort_order' => 9999,
                'is_active' => true,
            ],

        ]);
    }
}
