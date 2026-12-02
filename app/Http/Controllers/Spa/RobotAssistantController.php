<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Services\Robot\AiProviderManager;
use App\Services\Robot\RobotAiService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class RobotAssistantController extends Controller
{
    public function status(Request $request, AiProviderManager $manager)
    {
        $resolved = $this->resolveScope($request);

        return response()->json([
            'provider_configured' => $manager->configured(),
            'scope_type' => $resolved['scope_type'],
            'teacher' => $resolved['teacher'],
        ])->header('Cache-Control', 'no-store, private');
    }

    public function ask(Request $request, RobotAiService $ai, AiProviderManager $manager)
    {
        $data = $request->validate([
            'question' => ['required', 'string', 'max:500'],
            'context' => ['nullable', 'in:department,program,subject,knowledge'],
        ]);

        $resolved = $this->resolveScope($request);
        $result = $ai->answer(
            $data['question'],
            $manager->configured(),
            $data['context'] ?? null,
            $resolved['scope']
        );

        return response()->json($result)->header('Cache-Control', 'no-store, private');
    }

    private function resolveScope(Request $request): array
    {
        $user = $request->user();
        $teacher = null;

        if ($user && Schema::hasTable('teachers')) {
            $row = DB::table('teachers as t')
                ->leftJoin('departments as d', 'd.id', '=', 't.department_id')
                ->where('t.user_id', $user->id)
                ->where('t.is_active', 1)
                ->first(['t.id', 't.prefix', 't.first_name', 't.last_name', 'd.name_th as department_name']);

            if ($row) {
                $teacher = [
                    'id' => (int) $row->id,
                    'name' => trim(($row->prefix ?? '') . ($row->first_name ?? '') . ' ' . ($row->last_name ?? '')),
                    'department' => $row->department_name,
                ];
            }
        }

        if ($teacher !== null) {
            return [
                'scope_type' => 'teacher',
                'teacher' => $teacher,
                'scope' => [
                    'allow_internal' => true,
                    'is_admin' => false,
                    'teacher_id' => $teacher['id'],
                ],
            ];
        }

        if ($user && $user->hasAnyRole(['programmer', 'admin', 'executive'])) {
            return [
                'scope_type' => 'admin',
                'teacher' => null,
                'scope' => [
                    'allow_internal' => true,
                    'is_admin' => true,
                    'teacher_id' => null,
                ],
            ];
        }

        return [
            'scope_type' => 'general',
            'teacher' => null,
            'scope' => null,
        ];
    }
}
