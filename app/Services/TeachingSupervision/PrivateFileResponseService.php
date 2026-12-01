<?php

namespace App\Services\TeachingSupervision;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PrivateFileResponseService
{
    public function inline(
        string $absolutePath,
        string $mimeType,
        string $downloadName
    ): BinaryFileResponse {
        return response()->file($absolutePath, [
            'Content-Type' => $mimeType,
            'Content-Disposition' => $this->contentDisposition('inline', $downloadName),
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function range(
        Request $request,
        string $absolutePath,
        string $mimeType,
        string $downloadName
    ): StreamedResponse {
        $size = filesize($absolutePath);
        $start = 0;
        $end = $size - 1;
        $status = 200;

        $range = $request->header('Range');

        if ($range && preg_match('/bytes=(\d*)-(\d*)/', $range, $matches)) {
            $requestedStart = $matches[1] !== '' ? (int) $matches[1] : null;
            $requestedEnd = $matches[2] !== '' ? (int) $matches[2] : null;

            if ($requestedStart === null && $requestedEnd !== null) {
                $length = min($requestedEnd, $size);
                $start = max(0, $size - $length);
            } else {
                $start = $requestedStart ?? 0;
                $end = $requestedEnd ?? $end;
            }

            if ($start < 0 || $start >= $size || $end < $start) {
                return response()->stream(
                    static fn () => null,
                    416,
                    ['Content-Range' => "bytes */{$size}"]
                );
            }

            $end = min($end, $size - 1);
            $status = 206;
        }

        $length = $end - $start + 1;

        $headers = [
            'Content-Type' => $mimeType,
            'Content-Length' => (string) $length,
            'Accept-Ranges' => 'bytes',
            'Content-Disposition' => $this->contentDisposition('inline', $downloadName),
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
        ];

        if ($status === 206) {
            $headers['Content-Range'] = "bytes {$start}-{$end}/{$size}";
        }

        return response()->stream(function () use ($absolutePath, $start, $length) {
            $handle = fopen($absolutePath, 'rb');

            if ($handle === false) {
                return;
            }

            try {
                fseek($handle, $start);
                $remaining = $length;

                while ($remaining > 0 && !feof($handle)) {
                    $buffer = fread($handle, min(8192, $remaining));

                    if ($buffer === false || $buffer === '') {
                        break;
                    }

                    echo $buffer;
                    $remaining -= strlen($buffer);

                    if (connection_aborted()) {
                        break;
                    }
                }
            } finally {
                fclose($handle);
            }
        }, $status, $headers);
    }

    private function contentDisposition(string $type, string $filename): string
    {
        $fallback = preg_replace('/[^A-Za-z0-9._-]/', '_', $filename) ?: 'file';
        $encoded = rawurlencode($filename);

        return sprintf(
            "%s; filename=\"%s\"; filename*=UTF-8''%s",
            $type,
            $fallback,
            $encoded
        );
    }
}
