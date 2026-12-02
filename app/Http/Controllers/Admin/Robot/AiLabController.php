<?php
namespace App\Http\Controllers\Admin\Robot;

use App\Http\Controllers\Controller;
use App\Services\Robot\RobotAiService;
use App\Services\Robot\TeacherInsightService;
use Illuminate\Http\Request;
use Inertia\Inertia;

final class AiLabController extends Controller
{
    public function index(TeacherInsightService $insights){return Inertia::render('Robot/AiLab/Index',['providerConfigured'=>app(\App\Services\Robot\AiProviderManager::class)->configured(),'canManageProviders'=>auth()->user()->hasRole('programmer') && auth()->user()->can('robot.ai-providers.manage'),'teachers'=>$insights->activeTeachers()]);}
    public function ask(Request $request, RobotAiService $ai){
        $data=$request->validate(['question'=>'required|string|max:500','external'=>'sometimes|boolean','context'=>'nullable|in:department,program,subject,knowledge','teacher_id'=>'nullable|integer|min:1']);
        $scope=['allow_internal'=>true,'is_admin'=>true,'teacher_id'=>$data['teacher_id']??null];
        return response()->json($ai->answer($data['question'],(bool)($data['external']??false),$data['context']??null,$scope))->header('Cache-Control','no-store, private');
    }
}
