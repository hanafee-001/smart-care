<?php

namespace App\Http\Controllers\Spa\TeachingSupervision;

use App\Http\Controllers\Controller;
use App\Models\TeachingSupervisionSubmission;
use App\Services\TeachingSupervision\PrivateFileResponseService;
use App\Services\TeachingSupervision\TeachingSupervisionFileAccessService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class TeachingSupervisionFileController extends Controller
{
    public function lessonPlan(
        Request $request,
        TeachingSupervisionSubmission $submission,
        TeachingSupervisionFileAccessService $accessService,
        PrivateFileResponseService $responseService
    ): Response {
        abort_unless(
            $accessService->canView($request->user(), $submission),
            403,
            'คุณไม่มีสิทธิ์เปิดเอกสารนี้'
        );

        abort_unless($submission->lesson_plan_path, 404, 'ไม่พบไฟล์แผนการสอน');

        $disk = $submission->lesson_plan_disk ?: 'local';
        abort_unless(
            Storage::disk($disk)->exists($submission->lesson_plan_path),
            404,
            'ไม่พบไฟล์แผนการสอนใน Storage'
        );

        return $responseService->inline(
            Storage::disk($disk)->path($submission->lesson_plan_path),
            $submission->lesson_plan_mime_type ?: 'application/pdf',
            $submission->lesson_plan_original_name ?: 'lesson-plan.pdf'
        );
    }

    public function video(
        Request $request,
        TeachingSupervisionSubmission $submission,
        TeachingSupervisionFileAccessService $accessService,
        PrivateFileResponseService $responseService
    ): Response {
        abort_unless(
            $accessService->canView($request->user(), $submission),
            403,
            'คุณไม่มีสิทธิ์เปิดวิดีโอนี้'
        );

        abort_unless($submission->video_path, 404, 'ไม่พบไฟล์วิดีโอ');

        $disk = $submission->video_disk ?: 'local';
        abort_unless(
            Storage::disk($disk)->exists($submission->video_path),
            404,
            'ไม่พบไฟล์วิดีโอใน Storage'
        );

        return $responseService->range(
            $request,
            Storage::disk($disk)->path($submission->video_path),
            $submission->video_mime_type ?: 'video/mp4',
            $submission->video_original_name ?: 'teaching-video.mp4'
        );
    }
}
