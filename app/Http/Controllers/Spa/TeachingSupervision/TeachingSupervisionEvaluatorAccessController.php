<?php

namespace App\Http\Controllers\Spa\TeachingSupervision;

use App\Http\Controllers\Controller;
use App\Services\TeachingSupervision\TeachingSupervisionEvaluatorAccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TeachingSupervisionEvaluatorAccessController extends Controller
{
    public function __construct(
        private readonly TeachingSupervisionEvaluatorAccessService $accessService
    ) {
    }

    public function show(Request $request): JsonResponse
    {
        return response()->json(
            $this->accessService->forUser($request->user())
        );
    }
}
