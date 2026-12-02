<?php

namespace App\Http\Controllers\Spa\TeachingSupervision;

use App\Http\Controllers\Controller;
use App\Services\TeachingSupervision\TeachingSupervisionEvaluationWorkspaceService;
use Illuminate\Http\Request;

class TeachingSupervisionEvaluationWorkspaceController extends Controller
{
    public function index(
        Request $request,
        TeachingSupervisionEvaluationWorkspaceService $service
    ) {
        $validated = $request->validate([
            'assignment_id' => [
                'nullable',
                'integer',
                'exists:teaching_supervision_assignments,id',
            ],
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
}
