<?php
namespace App\Http\Controllers\Api\Robot;
use App\Http\Controllers\Controller;
use App\Services\Robot\RobotPhoneSession;
use Illuminate\Http\Request;
final class RobotPhoneController extends Controller
{
    public function index(Request $request, RobotPhoneSession $session)
    {
        $user=$request->user('web'); $active=$session->active($request); $links=[];
        if($active && $user){
            if($user->hasRole('student')){
                $student=$user->student()->where('is_active',true)->where('status','studying')->first();
                if($student){
                    if($user->can('robot.schedule.view'))$links['ตารางเรียน']=route('robot.phone.schedule',['kind'=>'group','id'=>$student->student_group_id],false);
                    foreach(['assembly'=>'การเข้าแถว','attendance'=>'การเข้าเรียน'] as $key=>$label)
                        if($user->can('robot.'.$key.'.view'))$links[$label]=route('robot.phone.personal',['source'=>$key,'id'=>$student->id],false);
                }
            }elseif($user->hasRole('teacher')){
                $teacher=$user->teacher()->where('is_active',true)->first();
                if($teacher && $user->can('robot.schedule.view'))$links['ตารางสอน']=route('robot.phone.schedule',['kind'=>'teacher','id'=>$teacher->id],false);
            }
            if(!$user->hasRole('student') && $user->can('robot.attendance-risk.view'))$links['นักเรียนที่ควรติดตาม']=route('robot.phone.risk',[],false);
        }
        return response()->view('robot.phone',['signedIn'=>(bool)$user,'active'=>$active,'links'=>$links])
            ->header('Cache-Control','private, no-store')->header('Referrer-Policy','no-referrer')->header('X-Frame-Options','DENY');
    }
    public function activate(Request $request, RobotPhoneSession $session)
    { $session->activate($request); return redirect()->route('robot.phone.index'); }
    public function revoke(Request $request, RobotPhoneSession $session)
    { $session->revoke($request); return redirect()->route('robot.phone.index'); }
}
