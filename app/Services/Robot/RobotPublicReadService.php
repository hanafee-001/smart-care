<?php

namespace App\Services\Robot;

use App\Services\Robot\PublicDataService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use InvalidArgumentException;

/**
 * A fail-closed read layer: no visitor request can choose a DB table or fields.
 * Live data requires a current source approval; otherwise use approved snapshots.
 */
class RobotPublicReadService
{
    private const SOURCES = [
        'department' => ['table' => 'departments', 'active_column' => 'is_active'],
        'program' => ['table' => 'programs', 'active_column' => 'is_active'],
        'subject' => ['table' => 'subjects', 'active_column' => 'status'],
    ];

    public function catalog(string $entityType, int $perPage = 10, ?int $page = null): JsonResponse
    {
        if (! array_key_exists($entityType, self::SOURCES)) {
            throw new InvalidArgumentException('Unsupported public entity.');
        }

        $source = self::SOURCES[$entityType];
        $live = app(PublicDataService::class);
        if ($live->approved($source['table'])) {
            $paginator = $live->query($source['table'])->paginate($perPage, ['*'], 'page', $page);
            return $this->response(array_map(function ($row) use ($source) {
                return [
                    'code' => $row->code, 'title' => $row->title, 'description' => null,
                    'source' => 'smart_care.'.$source['table'],
                    'updated_at' => $this->iso($row->updated_at), 'visibility' => 'public',
                ];
            }, $paginator->items()), $paginator);
        }
        // Table names come from a constant, never from user input.
        $query = DB::table('robot_public_entries')
            ->select(['code', 'title', 'description', 'updated_at'])
            ->where('entity_type', $entityType)
            ->where('status', 'published')
            ->whereNotNull('reviewed_by')
            ->whereNotNull('reviewed_at')
            ->whereNotNull('published_by')
            ->whereNotNull('published_at')
            ->whereNotNull('source_updated_at')
            ->where('published_at', '<=', now())
            ->whereExists(function ($sub) use ($source) {
                $sub->selectRaw('1')
                    ->from($source['table'].' as src')
                    ->whereColumn('src.id', 'robot_public_entries.source_id')
                    // After a source edit, require an administrator to re-review the snapshot.
                    ->whereColumn('src.updated_at', '=', 'robot_public_entries.source_updated_at');

                if ($source['active_column'] === 'status') {
                    $sub->where('src.status', 'active');
                } else {
                    $sub->where('src.is_active', true);
                }
            })
            ->orderBy('code')
            ->orderBy('title');

        $paginator = $query->paginate($perPage, ['*'], 'page', $page);
        $items = array_map(function ($row) use ($source) {
            return [
                'code' => $row->code,
                'title' => $row->title,
                'description' => $row->description,
                'source' => 'smart_care.'.$source['table'],
                'updated_at' => $this->iso($row->updated_at),
                'visibility' => 'public',
            ];
        }, $paginator->items());

        return $this->response($items, $paginator);
    }

    public function knowledge(int $perPage = 10, ?string $kind = null, ?int $page = null): JsonResponse
    {
        $query = DB::table('robot_knowledge_items')
            ->select(['slug', 'kind', 'title', 'question', 'answer', 'source_label', 'updated_at'])
            ->where('status', 'published')
            ->whereNotNull('reviewed_by')
            ->whereNotNull('reviewed_at')
            ->whereNotNull('published_by')
            ->whereNotNull('published_at')
            ->where('published_at', '<=', now())
            ->whereIn('kind', ['faq', 'announcement', 'news', 'article']);

        // Older isolated API fixtures predate the visibility column.
        if (Schema::hasColumn('robot_knowledge_items', 'visibility')) {
            $query->where('visibility', 'public');
        }

        if ($kind !== null) {
            $query->where('kind', $kind);
        }

        $paginator = $query->orderBy('slug')->paginate($perPage, ['*'], 'page', $page);
        $items = array_map(function ($row) {
            return [
                'code' => $row->slug,
                'kind' => $row->kind,
                'title' => $row->title,
                'question' => $row->question,
                'description' => $row->answer,
                'source' => $row->source_label ?: 'robot.knowledge',
                'updated_at' => $this->iso($row->updated_at),
                'visibility' => 'public',
            ];
        }, $paginator->items());

        return $this->response($items, $paginator);
    }

    private function iso(?string $value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->toIso8601String();
    }

    private function response(array $items, LengthAwarePaginator $paginator): JsonResponse
    {
        return response()->json([
            'data' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
            'links' => [
                'next' => $paginator->nextPageUrl(),
                'prev' => $paginator->previousPageUrl(),
            ],
        ])->header('X-Robot-Contract', 'm02-v1')->header('Cache-Control', 'no-store, private');
    }
}
