<?php

namespace App\Http\Controllers\Spa\TeachingSupervision;

use App\Http\Controllers\Controller;
use App\Http\Requests\TeachingSupervision\SaveTeachingSupervisionEvaluationRequest;
use App\Models\TeachingSupervisionAssignment;
use App\Services\TeachingSupervision\TeachingSupervisionEvaluationService;
use Illuminate\Http\Request;

class TeachingSupervisionEvaluationController extends Controller
{
    public function update(
        SaveTeachingSupervisionEvaluationRequest $request,
        TeachingSupervisionAssignment $assignment,
        TeachingSupervisionEvaluationService $service
    ) {
        $evaluation = $service->saveDraft(
            $request->user(),
            $assignment,
            $request->validated()
        );

        return response()->json([
            'message' => 'บันทึกร่างผลประเมินเรียบร้อยแล้ว',
            'evaluation' => $service->evaluationPayload($evaluation),
        ]);
    }

    public function submit(
        Request $request,
        TeachingSupervisionAssignment $assignment,
        TeachingSupervisionEvaluationService $service
    ) {
        $evaluation = $service->submit(
            $request->user(),
            $assignment
        );

        return response()->json([
            'message' => 'ส่งผลประเมินเรียบร้อยแล้ว',
            'evaluation' => $service->evaluationPayload($evaluation),
        ]);
    }
}
