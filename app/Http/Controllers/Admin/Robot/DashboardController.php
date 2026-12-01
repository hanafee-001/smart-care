<?php

namespace App\Http\Controllers\Admin\Robot;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $counts = [];
        foreach (['public_data' => 'robot_public_entries', 'knowledge' => 'robot_knowledge_items'] as $key => $table) {
            $rows = DB::table($table)->select('status', DB::raw('COUNT(*) as total'))->groupBy('status')->pluck('total', 'status');
            $counts[$key] = ['total' => (int) $rows->sum()];
            foreach (['draft', 'reviewed', 'published'] as $status) {
                $counts[$key][$status] = (int) $rows->get($status, 0);
            }
            $counts[$key]['other'] = $counts[$key]['total'] - $counts[$key]['draft'] - $counts[$key]['reviewed'] - $counts[$key]['published'];
        }

        $public=app(\App\Services\Robot\PublicDataService::class);
        $restricted=app(\App\Services\Robot\RestrictedDataApprovalService::class);
        $sources=[];
        foreach(['departments','programs','subjects'] as $key) $sources[$key]=$public->approved($key);
        foreach(['teacher_schedule','assembly','attendance','attendance_risk'] as $key) $sources[$key]=$restricted->approved($key);
        return Inertia::render('Robot/Dashboard', ['counts' => $counts,'sourceApprovals'=>$sources]);
    }
}
