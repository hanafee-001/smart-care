<?php
namespace App\Http\Controllers\Api\Robot;
use App\Http\Controllers\Controller;
use App\Services\Robot\{AttendanceAccessService,PersonalAssemblyService,PersonalAttendanceService,AttendanceRiskService};
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
final class ProtectedAttendanceController extends Controller
{
    public function personal(Request $request,string $source,string $id,AttendanceAccessService $access): JsonResponse
    {
        $user=$request->user('web');abort_unless($user,401);
        abort_unless(ctype_digit($id)&&strlen($id)<=18&&(int)$id>0,404);
        $access->authorizeStudent($user,$source,(int)$id);
        $service=$source==='assembly'?app(PersonalAssemblyService::class):app(PersonalAttendanceService::class);
        $data=$service->forStudent((int)$id);abort_if($data['status']==='target_not_found',404);
        return response()->json(['data'=>$data])->header('Cache-Control','private, no-store');
    }
    public function risk(Request $request,AttendanceAccessService $access,AttendanceRiskService $service): JsonResponse
    {
        $user=$request->user('web');abort_unless($user,401);
        return response()->json(['data'=>$service->summarize($access->riskGroups($user))])->header('Cache-Control','private, no-store');
    }
}
