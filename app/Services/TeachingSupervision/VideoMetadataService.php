<?php

namespace App\Services\TeachingSupervision;

use RuntimeException;

class VideoMetadataService
{
    /**
     * อ่าน Metadata วิดีโอจากไฟล์ Local ด้วย getID3
     *
     * @return array{
     *     duration_seconds:int,
     *     file_format:?string,
     *     mime_type:?string,
     *     width:?int,
     *     height:?int,
     *     warnings:array
     * }
     */
    public function analyze(string $absolutePath): array
    {
        if (!is_file($absolutePath) || !is_readable($absolutePath)) {
            throw new RuntimeException('ไม่พบไฟล์วิดีโอหรือ Server ไม่สามารถอ่านไฟล์ได้');
        }

        if (!class_exists('getID3')) {
            throw new RuntimeException(
                'ยังไม่ได้ติดตั้ง getID3 กรุณารัน composer require james-heinrich/getid3:^1.9.24'
            );
        }

        try {
            $analyzer = new \getID3();
            $metadata = $analyzer->analyze($absolutePath);
        } catch (\Throwable $exception) {
            throw new RuntimeException(
                'ไม่สามารถวิเคราะห์ Metadata ของวิดีโอได้',
                previous: $exception
            );
        }

        if (!is_array($metadata)) {
            throw new RuntimeException('รูปแบบผลวิเคราะห์วิดีโอไม่ถูกต้อง');
        }

        $errors = collect((array) ($metadata['error'] ?? []))
            ->filter(fn ($message) => filled($message))
            ->values()
            ->all();

        if ($errors) {
            throw new RuntimeException(
                'ไม่สามารถวิเคราะห์ไฟล์วิดีโอได้: ' . implode(' | ', $errors)
            );
        }

        $duration = (float) ($metadata['playtime_seconds'] ?? 0);

        if (!is_finite($duration) || $duration <= 0) {
            throw new RuntimeException('ไม่สามารถอ่านระยะเวลาจากไฟล์วิดีโอได้');
        }

        $fileFormat = strtolower(trim((string) ($metadata['fileformat'] ?? '')));

        /*
        | MP4 และ MOV อยู่ในตระกูล QuickTime container
        | getID3 โดยทั่วไปคืนค่า fileformat เป็น quicktime
        */
        if ($fileFormat !== '' && !in_array($fileFormat, ['quicktime', 'mp4'], true)) {
            throw new RuntimeException('โครงสร้างไฟล์ไม่ใช่วิดีโอ MP4 หรือ MOV ที่ระบบรองรับ');
        }

        $video = is_array($metadata['video'] ?? null)
            ? $metadata['video']
            : [];

        return [
            'duration_seconds' => (int) ceil($duration),
            'file_format' => $fileFormat ?: null,
            'mime_type' => filled($metadata['mime_type'] ?? null)
                ? (string) $metadata['mime_type']
                : null,
            'width' => isset($video['resolution_x'])
                ? (int) $video['resolution_x']
                : null,
            'height' => isset($video['resolution_y'])
                ? (int) $video['resolution_y']
                : null,
            'warnings' => collect((array) ($metadata['warning'] ?? []))
                ->filter(fn ($message) => filled($message))
                ->values()
                ->all(),
        ];
    }

    public function durationSeconds(string $absolutePath): int
    {
        return $this->analyze($absolutePath)['duration_seconds'];
    }
}
