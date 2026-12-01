<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\TeachingSupervision\TeachingSupervisionReportExcelExporter;
use App\Services\TeachingSupervision\TeachingSupervisionReportService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TeachingSupervisionReportController extends Controller
{
    public function index(
        Request $request,
        TeachingSupervisionReportService $service
    ): Response {
        [$cycleId, $filters] = $this->validatedFilters($request);
        $payload = $service->build($cycleId, $filters);

        return Inertia::render('TeachingSupervision/Reports', [
            'cycles' => $payload['cycles'],
            'selectedCycle' => $payload['selected_cycle'],
            'report' => [
                'summary' => $payload['summary'],
                'rows' => $payload['rows'],
                'filtered_count' => $payload['filtered_count'],
            ],
            'filters' => $payload['filters'],
            'statusOptions' => $payload['status_options'],
            'departmentOptions' => $payload['department_options'],
            'teamOptions' => $payload['team_options'],
        ]);
    }

    public function exportExcel(
        Request $request,
        TeachingSupervisionReportService $service,
        TeachingSupervisionReportExcelExporter $exporter
    ): StreamedResponse {
        [$cycleId, $filters] = $this->validatedFilters($request);
        $payload = $service->build($cycleId, $filters);

        return $exporter->download($payload);
    }

    private function validatedFilters(Request $request): array
    {
        $validated = $request->validate([
            'cycle_id' => [
                'nullable',
                'integer',
                'exists:teaching_supervision_cycles,id',
            ],
            'search' => ['nullable', 'string', 'max:255'],
            'department_id' => [
                'nullable',
                'integer',
                'exists:departments,id',
            ],
            'team_id' => [
                'nullable',
                'integer',
                'exists:teaching_supervision_teams,id',
            ],
            'status' => [
                'nullable',
                'string',
                Rule::in(['no_score', 'provisional', 'complete']),
            ],
        ]);

        $cycleId = isset($validated['cycle_id'])
            ? (int) $validated['cycle_id']
            : null;

        $filters = [
            'search' => $validated['search'] ?? '',
            'department_id' => $validated['department_id'] ?? null,
            'team_id' => $validated['team_id'] ?? null,
            'status' => $validated['status'] ?? '',
        ];

        return [$cycleId, $filters];
    }
}
