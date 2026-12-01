<?php

namespace App\Console\Commands;

use App\Models\TeachingSupervisionUploadSession;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class CleanupTeachingSupervisionUploads extends Command
{
    protected $signature = 'teaching-supervision:cleanup-uploads {--limit=200}';

    protected $description = 'ลบไฟล์ชั่วคราวของการอัปโหลดงานนิเทศที่หมดอายุ';

    public function handle(): int
    {
        $limit = max(1, (int) $this->option('limit'));
        $cleaned = 0;

        TeachingSupervisionUploadSession::query()
            ->where('expires_at', '<=', now())
            ->whereIn('status', [
                TeachingSupervisionUploadSession::STATUS_INITIALIZED,
                TeachingSupervisionUploadSession::STATUS_UPLOADING,
                TeachingSupervisionUploadSession::STATUS_FAILED,
            ])
            ->orderBy('id')
            ->limit($limit)
            ->get()
            ->each(function (TeachingSupervisionUploadSession $session) use (&$cleaned) {
                Storage::disk($session->disk)
                    ->deleteDirectory($session->temporary_directory);

                $session->chunks()->delete();
                $session->update([
                    'status' => TeachingSupervisionUploadSession::STATUS_EXPIRED,
                    'error_message' => 'การอัปโหลดหมดอายุและระบบลบไฟล์ชั่วคราวแล้ว',
                ]);

                $cleaned++;
            });

        $this->info("ล้างการอัปโหลดหมดอายุแล้ว {$cleaned} รายการ");

        return self::SUCCESS;
    }
}
