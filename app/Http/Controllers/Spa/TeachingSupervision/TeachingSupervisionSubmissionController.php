<?php

namespace App\Http\Controllers\Spa\TeachingSupervision;

use App\Http\Controllers\Controller;
use App\Http\Requests\TeachingSupervision\SaveTeachingSupervisionSubmissionRequest;
use App\Models\TeachingSupervisionAssignment;
use App\Services\TeachingSupervision\TeachingSupervisionSubmissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TeachingSupervisionSubmissionController extends Controller
{
    public function index(
        Request $request,
        TeachingSupervisionSubmissionService $service
    ): JsonResponse {
        $validated = $request->validate([
            'assignment_id' => ['nullable', 'integer'],
        ]);

        return response()->json(
            $service->pagePayload(
                $request->user(),
                isset($validated['assignment_id'])
                    ? (int) $validated['assignment_id']
                    : null
            )
        );
    }

    public function update(
        SaveTeachingSupervisionSubmissionRequest $request,
        TeachingSupervisionAssignment $assignment,
        TeachingSupervisionSubmissionService $service
    ): JsonResponse {
        $service->saveDraft(
            $request->user(),
            $assignment,
            $request->validated()
        );

        return response()->json([
            'message' => 'บันทึกร่างข้อมูลรับการนิเทศเรียบร้อยแล้ว',
            'selected_assignment' => $service->assignmentPayload(
                $request->user(),
                $assignment
            ),
        ]);
    }

    public function submit(
        Request $request,
        TeachingSupervisionAssignment $assignment,
        TeachingSupervisionSubmissionService $service
    ): JsonResponse {
        $validated = $request->validate([
            'video_access_confirmed' => ['nullable', 'boolean'],
            'video_duration_confirmed' => ['nullable', 'boolean'],
        ]);

        $service->submit($request->user(), $assignment, $validated);

        return response()->json([
            'message' => 'ส่งข้อมูลรับการนิเทศเรียบร้อยแล้ว',
            'selected_assignment' => $service->assignmentPayload(
                $request->user(),
                $assignment
            ),
        ]);
    }
}
