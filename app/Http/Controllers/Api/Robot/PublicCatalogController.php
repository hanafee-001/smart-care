<?php

namespace App\Http\Controllers\Api\Robot;

use App\Http\Controllers\Controller;
use App\Services\Robot\RobotPublicReadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class PublicCatalogController extends Controller
{
    public function departments(Request $request, RobotPublicReadService $service): JsonResponse
    {
        return $service->catalog('department', $this->perPage($request));
    }

    public function programs(Request $request, RobotPublicReadService $service): JsonResponse
    {
        return $service->catalog('program', $this->perPage($request));
    }

    public function subjects(Request $request, RobotPublicReadService $service): JsonResponse
    {
        return $service->catalog('subject', $this->perPage($request));
    }

    public function knowledge(Request $request, RobotPublicReadService $service): JsonResponse
    {
        $validated = Validator::make($request->query(), [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:30'],
            'kind' => ['sometimes', 'in:faq,announcement,news,article'],
        ])->validate();

        return $service->knowledge((int) ($validated['per_page'] ?? 10), $validated['kind'] ?? null);
    }

    private function perPage(Request $request): int
    {
        $validated = Validator::make($request->query(), [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:30'],
        ])->validate();

        return (int) ($validated['per_page'] ?? 10);
    }
}
