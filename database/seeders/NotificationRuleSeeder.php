<?php

namespace Database\Seeders;

use App\Models\NotificationRule;
use App\Models\NotificationType;
use Illuminate\Database\Seeder;

class NotificationRuleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run(): void
    {
        $rules = [
            [
                'notification_type_code' => 'system.announcement',
                'recipient_role' => 'user',
                'channel' => 'database',
                'timing_type' => 'immediate',
                'delay_minutes' => 0,
                'is_enabled' => true,
            ],
            [
                'notification_type_code' => 'attendance.absent.warning',
                'recipient_role' => 'advisor_teacher',
                'channel' => 'database',
                'timing_type' => 'immediate',
                'delay_minutes' => 0,
                'is_enabled' => true,
            ],
            [
                'notification_type_code' => 'attendance.session.not_submitted',
                'recipient_role' => 'teacher',
                'channel' => 'database',
                'timing_type' => 'scheduled',
                'delay_minutes' => 0,
                'is_enabled' => true,
            ],
            [
                'notification_type_code' => 'attendance.session.not_submitted',
                'recipient_role' => 'teacher',
                'channel' => 'webpush',
                'timing_type' => 'scheduled',
                'delay_minutes' => 0,
                'is_enabled' => true,
            ],
            [
                'notification_type_code' => 'student.profile.updated',
                'recipient_role' => 'advisor_teacher',
                'channel' => 'database',
                'timing_type' => 'immediate',
                'delay_minutes' => 0,
                'is_enabled' => true,
            ],
            [
                'notification_type_code' => 'attendance.absent.warning',
                'recipient_role' => 'advisor_teacher',
                'channel' => 'database',
                'timing_type' => 'scheduled',
                'delay_minutes' => 0,
                'is_enabled' => true,
            ],
            [
                'notification_type_code' => 'attendance.absent.warning',
                'recipient_role' => 'advisor_teacher',
                'channel' => 'webpush',
                'timing_type' => 'scheduled',
                'delay_minutes' => 0,
                'is_enabled' => true,
            ],
            [
                'notification_type_code' => 'attendance.absent.warning',
                'recipient_role' => 'guardian',
                'channel' => 'database',
                'timing_type' => 'scheduled',
                'delay_minutes' => 0,
                'is_enabled' => true,
            ],
            [
                'notification_type_code' => 'attendance.absent.warning',
                'recipient_role' => 'guardian',
                'channel' => 'webpush',
                'timing_type' => 'scheduled',
                'delay_minutes' => 0,
                'is_enabled' => true,
            ],
        ];

        foreach ($rules as $item) {
            $type = NotificationType::query()
                ->where('code', $item['notification_type_code'])
                ->first();

            if (!$type) {
                continue;
            }

            NotificationRule::updateOrCreate(
                [
                    'notification_type_id' => $type->id,
                    'recipient_role' => $item['recipient_role'],
                    'channel' => $item['channel'],
                    'timing_type' => $item['timing_type'],
                ],
                [
                    'delay_minutes' => $item['delay_minutes'],
                    'quiet_hours_start' => $item['quiet_hours_start'] ?? null,
                    'quiet_hours_end' => $item['quiet_hours_end'] ?? null,
                    'is_enabled' => $item['is_enabled'],
                ]
            );
        }
    }
}
