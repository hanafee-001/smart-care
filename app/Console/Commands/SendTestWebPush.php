<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Notifications\SmartCareWebPushTestNotification;
use Illuminate\Console\Command;

class SendTestWebPush extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'smartcare:test-webpush
        {user_id : ID ของ user ที่ต้องการส่งทดสอบ}
        {--title= : หัวข้อแจ้งเตือน}
        {--body= : รายละเอียดแจ้งเตือน}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'ส่ง Web Push Notification ทดสอบไปยังผู้ใช้ที่ระบุ';

    /**
     * Execute the console command.
     *
     * @return int
     */
    public function handle(): int
    {
        $user = User::query()->find($this->argument('user_id'));

        if (!$user) {
            $this->error('ไม่พบผู้ใช้');
            return self::FAILURE;
        }

        $title = $this->option('title') ?: 'ทดสอบ Push Notification';
        $body = $this->option('body') ?: 'Smart Care ส่ง Push Notification ได้แล้ว';

        $user->notify(new SmartCareWebPushTestNotification(
            title: $title,
            body: $body,
            url: '/notifications?status=unread'
        ));

        $this->info("ส่ง Web Push ทดสอบไปยัง user_id={$user->id} แล้ว");

        return self::SUCCESS;
    }
}
