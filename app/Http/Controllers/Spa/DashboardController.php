<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Services\Dashboard\DashboardScopeService;
use App\Services\Dashboard\ExecutiveDashboardService;
use App\Services\Dashboard\TeacherDashboardService;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(
        Request $request,
        DashboardScopeService $scopeService,
        TeacherDashboardService $teacherDashboardService,
        ExecutiveDashboardService $executiveDashboardService
    ) {
        $user = $request->user()->load([
            'roles',
            'teacher',
            'executive.position',
            'executive.division',
        ]);

        $scope = $scopeService->resolve($user);

        if ($scope['dashboard_type'] === 'teacher') {
            return response()->json(
                $teacherDashboardService->get($user, $scope)
            );
        }

        if ($scope['dashboard_type'] === 'executive') {
            return response()->json(
                $executiveDashboardService->get($user, $scope)
            );
        }

        return response()->json([
            'dashboard_type' => 'empty',
            'message' => 'ยังไม่มี Dashboard สำหรับบทบาทนี้',
            'user' => [
                'name' => $user->name,
                'role_name' => $user->role_name,
                'role_name_th' => $user->role_name_th,
            ],
        ]);
    }
}
