<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class AccessAuditController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'target_id' => ['nullable', 'integer', 'min:1'],
            'action' => ['nullable', 'in:grant,revoke'],
        ]);
        $query = DB::table('access_audit_logs as a')
            ->leftJoin('users as actor', 'actor.id', '=', 'a.actor_id')
            ->leftJoin('users as target', 'target.id', '=', 'a.target_id')
            ->select('a.id', 'a.actor_id', 'a.target_id', 'a.permission', 'a.guard_name',
                'a.direct_before', 'a.direct_after', 'a.created_at',
                'actor.name as actor_name', 'target.name as target_name');
        if (!empty($filters['target_id'])) $query->where('a.target_id', $filters['target_id']);
        if (!empty($filters['action'])) $query->where('a.direct_after', $filters['action'] === 'grant');
        $logs = $query->orderByDesc('a.id')->paginate(25)->withQueryString();
        return Inertia::render('AccessAudit/Index', ['logs' => $logs, 'filters' => $filters])
            ->toResponse($request)->header('Cache-Control', 'no-store');
    }
}
