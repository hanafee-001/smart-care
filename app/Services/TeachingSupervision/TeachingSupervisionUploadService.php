<?php

namespace App\Services\TeachingSupervision;

use App\Models\TeachingSupervisionAssignment;
use App\Models\TeachingSupervisionSubmission;
use App\Models\TeachingSupervisionUploadChunk;
use App\Models\TeachingSupervisionUploadSession;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

class TeachingSupervisionUploadService
{
    public function __construct(
        private VideoMetadataService $videoMetadataService
    ) {
    }

    public function initiate(User $user, array $data): TeachingSupervisionUploadSession
    {
        $assignment = TeachingSupervisionAssignment::query()
            ->with(['cycle', 'teacher', 'submission'])
            ->findOrFail($data['assignment_id']);

        $this->assertCanUpload($user, $assignment, $assignment->submission);
        $this->validateDeclaredFile($data);

        $submission = $assignment->submission()->firstOrCreate([], [
            'status' => 'draft',
        ]);

        $this->cancelActiveSessions(
            $user,
            $submission,
            $data['upload_type']
        );

        $disk = (string) config(
            'smartcare.teaching_supervision.storage.disk',
            env('SUPERVISION_PRIVATE_DISK', 'local')
        );
        $basePath = trim((string) config(
            'smartcare.teaching_supervision.storage.base_path',
            'teaching-supervision'
        ), '/');
        $chunkSize = max(
            1024 * 1024,
            (int) config('smartcare.teaching_supervision.video.chunk_size_mb', 5)
                * 1024 * 1024
        );
        $totalSize = (int) $data['total_size'];
        $totalChunks = (int) ceil($totalSize / $chunkSize);
        $uuid = (string) Str::uuid();
        $temporaryDirectory = "{$basePath}/tmp/{$user->id}/{$uuid}";

        Storage::disk($disk)->makeDirectory("{$temporaryDirectory}/chunks");

        return TeachingSupervisionUploadSession::create([
            'uuid' => $uuid,
            'submission_id' => $submission->id,
            'user_id' => $user->id,
            'upload_type' => $data['upload_type'],
            'disk' => $disk,
            'temporary_directory' => $temporaryDirectory,
            'original_name' => $data['original_name'],
            'declared_mime_type' => $data['mime_type'] ?? null,
            'total_size' => $totalSize,
            'chunk_size' => $chunkSize,
            'total_chunks' => $totalChunks,
            'uploaded_chunks' => 0,
            'status' => TeachingSupervisionUploadSession::STATUS_INITIALIZED,
            'expected_checksum' => $data['checksum'] ?? null,
            'expires_at' => now()->addHours(max(
                1,
                (int) config(
                    'smartcare.teaching_supervision.video.temporary_expire_hours',
                    24
                )
            )),
        ]);
    }

    public function storeChunk(
        User $user,
        TeachingSupervisionUploadSession $session,
        int $chunkIndex,
        UploadedFile $chunk,
        ?string $clientChecksum = null
    ): TeachingSupervisionUploadSession {
        $this->assertSessionOwner($user, $session);
        $this->assertSessionWritable($session);

        if ($chunkIndex < 0 || $chunkIndex >= $session->total_chunks) {
            throw ValidationException::withMessages([
                'chunk' => 'ลำดับส่วนย่อยของไฟล์อยู่นอกช่วงที่กำหนด',
            ]);
        }

        $expectedSize = $chunkIndex === $session->total_chunks - 1
            ? $session->total_size - ($session->chunk_size * $chunkIndex)
            : $session->chunk_size;
        $actualSize = (int) $chunk->getSize();

        if ($actualSize !== $expectedSize) {
            throw ValidationException::withMessages([
                'chunk' => "ขนาดส่วนย่อยไม่ถูกต้อง ระบบคาดไว้ {$expectedSize} ไบต์ แต่ได้รับ {$actualSize} ไบต์",
            ]);
        }

        $checksum = hash_file('sha256', $chunk->getRealPath());

        if ($clientChecksum && !hash_equals(strtolower($clientChecksum), $checksum)) {
            throw ValidationException::withMessages([
                'chunk' => 'Checksum ของส่วนย่อยไม่ตรงกัน กรุณาอัปโหลดส่วนนี้ใหม่',
            ]);
        }

        $path = sprintf(
            '%s/chunks/%08d.part',
            $session->temporary_directory,
            $chunkIndex
        );
        $stream = fopen($chunk->getRealPath(), 'rb');

        if ($stream === false) {
            throw new RuntimeException('ไม่สามารถเปิดอ่านข้อมูลส่วนย่อยได้');
        }

        try {
            if (!Storage::disk($session->disk)->put($path, $stream)) {
                throw new RuntimeException('ไม่สามารถบันทึกข้อมูลส่วนย่อยลง Storage ได้');
            }
        } finally {
            fclose($stream);
        }

        TeachingSupervisionUploadChunk::updateOrCreate(
            [
                'upload_session_id' => $session->id,
                'chunk_index' => $chunkIndex,
            ],
            [
                'size' => $actualSize,
                'checksum' => $checksum,
                'path' => $path,
                'uploaded_at' => now(),
            ]
        );

        $session->update([
            'uploaded_chunks' => $session->chunks()->count(),
            'status' => TeachingSupervisionUploadSession::STATUS_UPLOADING,
            'error_message' => null,
        ]);

        return $session->refresh();
    }

    public function complete(
        User $user,
        TeachingSupervisionUploadSession $session
    ): TeachingSupervisionUploadSession {
        $this->assertSessionOwner($user, $session);
        $this->assertSessionWritable($session);

        $session->load(['chunks', 'submission.assignment.cycle', 'submission.assignment.teacher']);
        $this->assertCanUpload(
            $user,
            $session->submission->assignment,
            $session->submission
        );

        $chunks = $session->chunks
            ->sortBy('chunk_index')
            ->values();

        if ($chunks->count() !== $session->total_chunks) {
            throw ValidationException::withMessages([
                'upload' => "อัปโหลดไฟล์ยังไม่ครบ {$session->uploaded_chunks}/{$session->total_chunks} ส่วน",
            ]);
        }

        foreach (range(0, $session->total_chunks - 1) as $index) {
            if ((int) $chunks[$index]->chunk_index !== $index) {
                throw ValidationException::withMessages([
                    'upload' => 'พบส่วนย่อยของไฟล์ไม่ต่อเนื่อง กรุณาอัปโหลดใหม่',
                ]);
            }
        }

        $session->update([
            'status' => TeachingSupervisionUploadSession::STATUS_ASSEMBLING,
            'error_message' => null,
        ]);

        $assembledPath = "{$session->temporary_directory}/assembled.tmp";

        try {
            $this->assembleChunks($session, $chunks->all(), $assembledPath);

            $absolutePath = $this->absolutePath($session->disk, $assembledPath);
            $actualSize = filesize($absolutePath);

            if ($actualSize !== $session->total_size) {
                throw new RuntimeException(
                    "ขนาดไฟล์หลังรวมไม่ตรงกัน คาดไว้ {$session->total_size} ไบต์ แต่ได้ {$actualSize} ไบต์"
                );
            }

            $actualChecksum = hash_file('sha256', $absolutePath);

            if (
                $session->expected_checksum
                && !hash_equals(
                    strtolower($session->expected_checksum),
                    $actualChecksum
                )
            ) {
                throw new RuntimeException('Checksum ของไฟล์ฉบับสมบูรณ์ไม่ตรงกัน');
            }

            $detectedMimeType = $this->detectMimeType($absolutePath);
            [$extension, $durationSeconds] = $this->validateCompletedFile(
                $session,
                $absolutePath,
                $detectedMimeType
            );

            $finalPath = $this->finalPath($session, $extension);
            Storage::disk($session->disk)->makeDirectory(dirname($finalPath));

            if (!Storage::disk($session->disk)->move($assembledPath, $finalPath)) {
                throw new RuntimeException('ไม่สามารถย้ายไฟล์ไปยังพื้นที่จัดเก็บถาวรได้');
            }

            $oldFile = DB::transaction(function () use (
                $session,
                $finalPath,
                $detectedMimeType,
                $actualChecksum,
                $durationSeconds
            ) {
                $lockedSession = TeachingSupervisionUploadSession::query()
                    ->lockForUpdate()
                    ->findOrFail($session->id);
                $submission = TeachingSupervisionSubmission::query()
                    ->lockForUpdate()
                    ->findOrFail($lockedSession->submission_id);

                $oldFile = $this->attachFileToSubmission(
                    $submission,
                    $lockedSession,
                    $finalPath,
                    $detectedMimeType,
                    $durationSeconds,
                    $actualChecksum
                );

                $lockedSession->update([
                    'detected_mime_type' => $detectedMimeType,
                    'actual_checksum' => $actualChecksum,
                    'final_path' => $finalPath,
                    'status' => TeachingSupervisionUploadSession::STATUS_COMPLETED,
                    'completed_at' => now(),
                    'error_message' => null,
                ]);

                return $oldFile;
            });

            if ($oldFile && $oldFile['path'] !== $finalPath) {
                Storage::disk($oldFile['disk'])->delete($oldFile['path']);
            }

            $this->deleteTemporaryFiles($session);
            $session->chunks()->delete();

            return $session->refresh();
        } catch (Throwable $exception) {
            $session->update([
                'status' => TeachingSupervisionUploadSession::STATUS_FAILED,
                'error_message' => Str::limit($exception->getMessage(), 3000),
            ]);

            throw $exception;
        }
    }

    public function cancel(
        User $user,
        TeachingSupervisionUploadSession $session
    ): void {
        $this->assertSessionOwner($user, $session);

        if ($session->status === TeachingSupervisionUploadSession::STATUS_COMPLETED) {
            throw ValidationException::withMessages([
                'upload' => 'ไฟล์นี้อัปโหลดเสร็จและบันทึกเข้าข้อมูลรับการนิเทศแล้ว',
            ]);
        }

        $this->deleteTemporaryFiles($session);
        $session->chunks()->delete();
        $session->update([
            'status' => TeachingSupervisionUploadSession::STATUS_CANCELLED,
            'cancelled_at' => now(),
        ]);
    }

    public function sessionPayload(
        TeachingSupervisionUploadSession $session
    ): array {
        $session->loadMissing('chunks');

        return [
            'uuid' => $session->uuid,
            'submission_id' => $session->submission_id,
            'upload_type' => $session->upload_type,
            'original_name' => $session->original_name,
            'total_size' => $session->total_size,
            'chunk_size' => $session->chunk_size,
            'total_chunks' => $session->total_chunks,
            'uploaded_chunks' => $session->uploaded_chunks,
            'uploaded_chunk_indexes' => $session->chunks
                ->pluck('chunk_index')
                ->map(fn ($index) => (int) $index)
                ->sort()
                ->values(),
            'progress' => $session->total_chunks > 0
                ? round(($session->uploaded_chunks / $session->total_chunks) * 100, 2)
                : 0,
            'status' => $session->status,
            'error_message' => $session->error_message,
            'expires_at' => optional($session->expires_at)->toIso8601String(),
            'completed_at' => optional($session->completed_at)->toIso8601String(),
            'attachment' => $session->status === TeachingSupervisionUploadSession::STATUS_COMPLETED
                ? $this->attachmentPayload($session->submission()->first())
                : null,
        ];
    }

    private function validateDeclaredFile(array $data): void
    {
        $uploadType = $data['upload_type'];
        $maxSizeMb = $uploadType === TeachingSupervisionUploadSession::TYPE_VIDEO
            ? (int) config('smartcare.teaching_supervision.video.max_size_mb', 500)
            : (int) config('smartcare.teaching_supervision.lesson_plan.max_size_mb', 10);
        $allowedMimeTypes = $uploadType === TeachingSupervisionUploadSession::TYPE_VIDEO
            ? config('smartcare.teaching_supervision.video.allowed_mime_types', [])
            : config('smartcare.teaching_supervision.lesson_plan.allowed_mime_types', []);

        if ((int) $data['total_size'] > $maxSizeMb * 1024 * 1024) {
            throw ValidationException::withMessages([
                'total_size' => "ไฟล์มีขนาดเกิน {$maxSizeMb} MB",
            ]);
        }

        if (
            !empty($data['mime_type'])
            && !in_array($data['mime_type'], $allowedMimeTypes, true)
        ) {
            throw ValidationException::withMessages([
                'mime_type' => 'ชนิดไฟล์ไม่อยู่ในรายการที่ระบบอนุญาต',
            ]);
        }
    }

    private function assertCanUpload(
        User $user,
        TeachingSupervisionAssignment $assignment,
        ?TeachingSupervisionSubmission $submission
    ): void {
        if ((int) $assignment->teacher?->user_id !== (int) $user->id) {
            throw new AuthorizationException('คุณไม่มีสิทธิ์อัปโหลดไฟล์ให้กับงานนิเทศนี้');
        }

        if ($assignment->status !== 'assigned') {
            throw ValidationException::withMessages([
                'assignment_id' => 'งานนิเทศนี้ไม่ได้อยู่ในสถานะที่อัปโหลดข้อมูลได้',
            ]);
        }

        if (in_array($assignment->cycle?->status, ['completed', 'closed'], true)) {
            throw ValidationException::withMessages([
                'assignment_id' => 'รอบนิเทศนี้เสร็จสิ้นหรือปิดรอบแล้ว',
            ]);
        }

        if ($submission && !in_array($submission->status, ['draft', 'returned'], true)) {
            throw ValidationException::withMessages([
                'assignment_id' => 'ข้อมูลรับการนิเทศถูกส่งแล้ว จึงไม่สามารถเปลี่ยนไฟล์ได้',
            ]);
        }

        if (
            (!$submission || $submission->status !== 'returned')
            && $assignment->cycle?->status !== 'submission_open'
        ) {
            throw ValidationException::withMessages([
                'assignment_id' => 'รอบนิเทศยังไม่เปิดรับข้อมูลจากครู',
            ]);
        }
    }

    private function assertSessionOwner(
        User $user,
        TeachingSupervisionUploadSession $session
    ): void {
        if ((int) $session->user_id !== (int) $user->id) {
            throw new AuthorizationException('คุณไม่มีสิทธิ์เข้าถึงการอัปโหลดนี้');
        }
    }

    private function assertSessionWritable(
        TeachingSupervisionUploadSession $session
    ): void {
        if ($session->expires_at?->isPast()) {
            $session->update([
                'status' => TeachingSupervisionUploadSession::STATUS_EXPIRED,
            ]);

            throw ValidationException::withMessages([
                'upload' => 'การอัปโหลดนี้หมดอายุแล้ว กรุณาเริ่มอัปโหลดใหม่',
            ]);
        }

        if ($session->isTerminal()) {
            throw ValidationException::withMessages([
                'upload' => 'การอัปโหลดนี้สิ้นสุดแล้ว',
            ]);
        }

        if ($session->status === TeachingSupervisionUploadSession::STATUS_ASSEMBLING) {
            throw ValidationException::withMessages([
                'upload' => 'ระบบกำลังรวมไฟล์ กรุณารอสักครู่',
            ]);
        }
    }

    private function cancelActiveSessions(
        User $user,
        TeachingSupervisionSubmission $submission,
        string $uploadType
    ): void {
        TeachingSupervisionUploadSession::query()
            ->where('submission_id', $submission->id)
            ->where('user_id', $user->id)
            ->where('upload_type', $uploadType)
            ->whereIn('status', [
                TeachingSupervisionUploadSession::STATUS_INITIALIZED,
                TeachingSupervisionUploadSession::STATUS_UPLOADING,
                TeachingSupervisionUploadSession::STATUS_FAILED,
            ])
            ->get()
            ->each(function (TeachingSupervisionUploadSession $session) {
                $this->deleteTemporaryFiles($session);
                $session->chunks()->delete();
                $session->update([
                    'status' => TeachingSupervisionUploadSession::STATUS_CANCELLED,
                    'cancelled_at' => now(),
                ]);
            });
    }

    private function assembleChunks(
        TeachingSupervisionUploadSession $session,
        array $chunks,
        string $assembledPath
    ): void {
        $disk = Storage::disk($session->disk);
        $absoluteAssembledPath = $this->absolutePath($session->disk, $assembledPath);
        $directory = dirname($absoluteAssembledPath);

        if (!is_dir($directory) && !mkdir($directory, 0775, true) && !is_dir($directory)) {
            throw new RuntimeException('ไม่สามารถสร้างโฟลเดอร์สำหรับรวมไฟล์ได้');
        }

        $output = fopen($absoluteAssembledPath, 'wb');

        if ($output === false) {
            throw new RuntimeException('ไม่สามารถสร้างไฟล์ฉบับสมบูรณ์ได้');
        }

        try {
            foreach ($chunks as $chunk) {
                $input = $disk->readStream($chunk->path);

                if ($input === false) {
                    throw new RuntimeException(
                        "ไม่สามารถอ่านส่วนย่อยลำดับ {$chunk->chunk_index} ได้"
                    );
                }

                try {
                    if (stream_copy_to_stream($input, $output) === false) {
                        throw new RuntimeException(
                            "ไม่สามารถรวมส่วนย่อยลำดับ {$chunk->chunk_index} ได้"
                        );
                    }
                } finally {
                    fclose($input);
                }
            }
        } finally {
            fclose($output);
        }
    }

    private function detectMimeType(string $absolutePath): string
    {
        $finfo = finfo_open(FILEINFO_MIME_TYPE);

        if ($finfo === false) {
            throw new RuntimeException('Server ไม่รองรับการตรวจ MIME type');
        }

        try {
            $mimeType = finfo_file($finfo, $absolutePath);
        } finally {
            finfo_close($finfo);
        }

        if (!$mimeType) {
            throw new RuntimeException('ไม่สามารถตรวจสอบชนิดไฟล์ได้');
        }

        return $mimeType;
    }

    private function validateCompletedFile(
        TeachingSupervisionUploadSession $session,
        string $absolutePath,
        string $detectedMimeType
    ): array {
        if ($session->upload_type === TeachingSupervisionUploadSession::TYPE_LESSON_PLAN) {
            $allowedMimeTypes = config(
                'smartcare.teaching_supervision.lesson_plan.allowed_mime_types',
                ['application/pdf']
            );

            if (!in_array($detectedMimeType, $allowedMimeTypes, true)) {
                throw new RuntimeException('ไฟล์แผนการสอนต้องเป็น PDF เท่านั้น');
            }

            $header = file_get_contents($absolutePath, false, null, 0, 5);

            if ($header !== '%PDF-') {
                throw new RuntimeException('โครงสร้างไฟล์ไม่ใช่เอกสาร PDF ที่ถูกต้อง');
            }

            return ['pdf', null];
        }

        $allowedMimeTypes = config(
            'smartcare.teaching_supervision.video.allowed_mime_types',
            ['video/mp4', 'video/quicktime']
        );

        if (!in_array($detectedMimeType, $allowedMimeTypes, true)) {
            throw new RuntimeException('ชนิดไฟล์วิดีโอไม่อยู่ในรายการที่ระบบอนุญาต');
        }

        $durationSeconds = $this->videoMetadataService->durationSeconds($absolutePath);
        $maxDurationSeconds = (int) config(
            'smartcare.teaching_supervision.video.max_duration_seconds',
            900
        );

        if ($durationSeconds > $maxDurationSeconds) {
            $maxMinutes = (int) floor($maxDurationSeconds / 60);

            throw new RuntimeException(
                "วิดีโอมีความยาว {$durationSeconds} วินาที เกินกำหนดสูงสุด {$maxMinutes} นาที"
            );
        }

        return [
            $detectedMimeType === 'video/quicktime' ? 'mov' : 'mp4',
            $durationSeconds,
        ];
    }

    private function finalPath(
        TeachingSupervisionUploadSession $session,
        string $extension
    ): string {
        $basePath = trim((string) config(
            'smartcare.teaching_supervision.storage.base_path',
            'teaching-supervision'
        ), '/');
        $folder = $session->upload_type === TeachingSupervisionUploadSession::TYPE_VIDEO
            ? 'videos'
            : 'lesson-plans';

        return sprintf(
            '%s/submissions/%d/%s/%s.%s',
            $basePath,
            $session->submission_id,
            $folder,
            $session->uuid,
            $extension
        );
    }

    private function attachFileToSubmission(
        TeachingSupervisionSubmission $submission,
        TeachingSupervisionUploadSession $session,
        string $finalPath,
        string $detectedMimeType,
        ?int $durationSeconds,
        string $actualChecksum
    ): ?array {
        if ($session->upload_type === TeachingSupervisionUploadSession::TYPE_LESSON_PLAN) {
            $oldFile = $submission->lesson_plan_path
                ? [
                    'disk' => $submission->lesson_plan_disk ?: $session->disk,
                    'path' => $submission->lesson_plan_path,
                ]
                : null;

            $submission->update([
                'lesson_plan_disk' => $session->disk,
                'lesson_plan_path' => $finalPath,
                'lesson_plan_original_name' => $session->original_name,
                'lesson_plan_mime_type' => $detectedMimeType,
                'lesson_plan_size' => $session->total_size,
                'lesson_plan_uploaded_at' => now(),
            ]);

            return $oldFile;
        }

        $oldFile = $submission->video_path
            ? [
                'disk' => $submission->video_disk ?: $session->disk,
                'path' => $submission->video_path,
            ]
            : null;

        $submission->update([
            'video_source_type' => 'upload',
            'video_disk' => $session->disk,
            'video_path' => $finalPath,
            'video_original_name' => $session->original_name,
            'video_mime_type' => $detectedMimeType,
            'video_size' => $session->total_size,
            'video_duration_seconds' => $durationSeconds,
            'video_checksum' => $actualChecksum,
            'video_uploaded_at' => now(),
            'video_url' => null,
            'video_provider' => null,
        ]);

        return $oldFile;
    }

    private function attachmentPayload(?TeachingSupervisionSubmission $submission): ?array
    {
        if (!$submission) {
            return null;
        }

        return [
            'lesson_plan' => $submission->lesson_plan_path
                ? [
                    'name' => $submission->lesson_plan_original_name,
                    'mime_type' => $submission->lesson_plan_mime_type,
                    'size' => $submission->lesson_plan_size,
                    'uploaded_at' => optional($submission->lesson_plan_uploaded_at)->toIso8601String(),
                    'view_url' => "/api/teaching-supervision/submissions/{$submission->id}/lesson-plan",
                ]
                : null,
            'video' => $submission->video_path
                ? [
                    'name' => $submission->video_original_name,
                    'mime_type' => $submission->video_mime_type,
                    'size' => $submission->video_size,
                    'duration_seconds' => $submission->video_duration_seconds,
                    'uploaded_at' => optional($submission->video_uploaded_at)->toIso8601String(),
                    'stream_url' => "/api/teaching-supervision/submissions/{$submission->id}/video",
                ]
                : null,
        ];
    }

    private function deleteTemporaryFiles(
        TeachingSupervisionUploadSession $session
    ): void {
        Storage::disk($session->disk)->deleteDirectory($session->temporary_directory);
    }

    private function absolutePath(string $disk, string $path): string
    {
        try {
            return Storage::disk($disk)->path($path);
        } catch (Throwable $exception) {
            throw new RuntimeException(
                'ระบบ Chunk Upload ต้องใช้ Private Storage แบบ Local disk',
                previous: $exception
            );
        }
    }
}
