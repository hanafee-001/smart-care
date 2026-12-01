<?php

namespace App\Http\Controllers\Api\Robot;

use App\Http\Controllers\Controller;
use App\Services\Robot\ScheduleAccessService;
use App\Services\Robot\TeacherScheduleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ProtectedScheduleController extends Controller
{
    public function show(Request $request, string $kind, string $id, ScheduleAccessService $access, TeacherScheduleService $schedules): JsonResponse
    {
        // The web guard is intentional: no robot token or public access in D.3.
        $user = $request->user('web');
        abort_unless($user, 401);
        abort_unless(ctype_digit($id) && strlen($id) <= 18 && (int) $id > 0, 404);
        $target = (int) $id;
        $access->authorize($user, $kind, $target);
        $data = $kind === 'teacher' ? $schedules->forTeacher($target) : $schedules->forGroup($target);
        abort_if($data['status'] === 'target_not_found', 404);
        return response()->json(['data' => $data])->header('Cache-Control', 'private, no-store');
    }
}
