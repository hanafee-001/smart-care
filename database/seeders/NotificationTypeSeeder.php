<?php

namespace Database\Seeders;

use App\Models\NotificationType;
use Illuminate\Database\Seeder;

class NotificationTypeSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        $types = [
            [
                'code' => 'system.announcement',
                'name_th' => 'ประกาศจากระบบ',
                'name_en' => 'System Announcement',
                'description' => 'ประกาศทั่วไปจากระบบ Smart Care',
                'icon' => 'megaphone',
                'color' => 'violet',
                'default_channels' => ['database'],
                'is_push_enabled' => false,
                'sort_order' => 10,
            ],
            [
                'code' => 'attendance.absent.warning',
                'name_th' => 'แจ้งเตือนนักเรียนขาดเรียน',
                'name_en' => 'Attendance Absent Warning',
                'description' => 'แจ้งเตือนกรณีนักเรียนขาดเรียนตามเงื่อนไข',
                'icon' => 'calendar-x',
                'color' => 'rose',
                'default_channels' => ['database', 'webpush'],
                'is_push_enabled' => true,
                'sort_order' => 20,
            ],
            [
                'code' => 'attendance.session.not_submitted',
                'name_th' => 'แจ้งเตือนครูยังไม่ส่งผลเช็คชื่อ',
                'name_en' => 'Attendance Session Not Submitted',
                'description' => 'แจ้งเตือนครูผู้สอนกรณียังไม่ส่งผลเช็คชื่อ',
                'icon' => 'clock-alert',
                'color' => 'amber',
                'default_channels' => ['database', 'webpush'],
                'is_push_enabled' => true,
                'sort_order' => 30,
            ],
            [
                'code' => 'student.profile.updated',
                'name_th' => 'ข้อมูลนักเรียนถูกแก้ไข',
                'name_en' => 'Student Profile Updated',
                'description' => 'แจ้งเตือนเมื่อมีการปรับปรุงข้อมูลนักเรียน',
                'icon' => 'user-check',
                'color' => 'sky',
                'default_channels' => ['database'],
                'is_push_enabled' => false,
                'sort_order' => 40,
            ],
        ];

        foreach ($types as $type) {
            NotificationType::updateOrCreate(
                ['code' => $type['code']],
                $type
            );
        }
    }
}
