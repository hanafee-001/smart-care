<?php

namespace App\Http\Controllers\Spa\TeachingSupervision;

use App\Http\Controllers\Controller;
use App\Http\Requests\TeachingSupervision\InitiateTeachingSupervisionUploadRequest;
use App\Http\Requests\TeachingSupervision\UploadTeachingSupervisionChunkRequest;
use App\Models\TeachingSupervisionUploadSession;
use App\Services\TeachingSupervision\TeachingSupervisionUploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TeachingSupervisionUploadController extends Controller
{
    public function initiate(
        InitiateTeachingSupervisionUploadRequest $request,
        TeachingSupervisionUploadService $service
    ): JsonResponse {
        $session = $service->initiate(
            $request->user(),
            $request->validated()
        );

        return response()->json([
            'message' => 'เริ่มการอัปโหลดเรียบร้อยแล้ว',
            'upload' => $service->sessionPayload($session),
        ], 201);
    }

    public function status(
        Request $request,
        TeachingSupervisionUploadSession $uploadSession,
        TeachingSupervisionUploadService $service
    ): JsonResponse {
        abort_unless(
            (int) $uploadSession->user_id === (int) $request->user()->id,
            403,
            'คุณไม่มีสิทธิ์เข้าถึงการอัปโหลดนี้'
        );

        return response()->json([
            'upload' => $service->sessionPayload($uploadSession),
        ]);
    }

    public function storeChunk(
        UploadTeachingSupervisionChunkRequest $request,
        TeachingSupervisionUploadSession $uploadSession,
        int $chunkIndex,
        TeachingSupervisionUploadService $service
    ): JsonResponse {
        $session = $service->storeChunk(
            $request->user(),
            $uploadSession,
            $chunkIndex,
            $request->file('chunk'),
            $request->input('checksum')
        );

        return response()->json([
            'message' => 'อัปโหลดส่วนย่อยเรียบร้อยแล้ว',
            'upload' => $service->sessionPayload($session),
        ]);
    }

    public function complete(
        Request $request,
        TeachingSupervisionUploadSession $uploadSession,
        TeachingSupervisionUploadService $service
    ): JsonResponse {
        $session = $service->complete(
            $request->user(),
            $uploadSession
        );

        return response()->json([
            'message' => 'อัปโหลดและตรวจสอบไฟล์เรียบร้อยแล้ว',
            'upload' => $service->sessionPayload($session),
        ]);
    }

    public function cancel(
        Request $request,
        TeachingSupervisionUploadSession $uploadSession,
        TeachingSupervisionUploadService $service
    ): JsonResponse {
        $service->cancel($request->user(), $uploadSession);

        return response()->json([
            'message' => 'ยกเลิกการอัปโหลดเรียบร้อยแล้ว',
        ]);
    }
}
