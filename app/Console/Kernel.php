<?php

namespace App\Console;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

class Kernel extends ConsoleKernel
{
    /**
     * Define the application's command schedule.
     *
     * @param  \Illuminate\Console\Scheduling\Schedule  $schedule
     * @return void
     */
    protected function schedule(Schedule $schedule)
    {
        // $schedule->command('inspire')->hourly();

        /*
        |--------------------------------------------------------------------------
        | แจ้งเตือนครูยังไม่ส่งผลเช็คชื่อ
        |--------------------------------------------------------------------------
        | จันทร์–ศุกร์ เวลา 17:40 น.
        */
        $schedule->command('smartcare:check-attendance-not-submitted')
            ->weekdays()
            ->dailyAt('17:40')
            ->timezone('Asia/Bangkok')
            ->withoutOverlapping();

        /*
        |--------------------------------------------------------------------------
        | ตรวจสอบนักเรียนขาดเรียนถึงเกณฑ์แจ้งเตือน
        |--------------------------------------------------------------------------
        | จันทร์–ศุกร์ เวลา 18:00 น.
        */
        $schedule->command('smartcare:check-attendance-absent-warnings')
            ->weekdays()
            ->dailyAt('18:00')
            ->timezone('Asia/Bangkok')
            ->withoutOverlapping();

        /*
        |--------------------------------------------------------------------------
        | ล้างไฟล์ชั่วคราวของระบบนิเทศการสอน
        |--------------------------------------------------------------------------
        */
        $schedule->command('teaching-supervision:cleanup-uploads')
            ->hourly()
            ->timezone('Asia/Bangkok')
            ->withoutOverlapping();
    }

    /**
     * Register the commands for the application.
     *
     * @return void
     */
    protected function commands()
    {
        $this->load(__DIR__ . '/Commands');

        require base_path('routes/console.php');
    }
}
