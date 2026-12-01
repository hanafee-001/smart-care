<?php
namespace App\Http\Controllers\Admin\Robot;

use App\Http\Controllers\Controller;
use App\Services\Robot\RobotAiService;
use Illuminate\Http\Request;
use Inertia\Inertia;

final class AiLabController extends Controller
{
    public function index(){return Inertia::render('Robot/AiLab/Index',['providerConfigured'=>app(\App\Services\Robot\AiProviderManager::class)->configured(),'canManageProviders'=>auth()->user()->hasRole('programmer') && auth()->user()->can('robot.ai-providers.manage')]);}
    public function ask(Request $request, RobotAiService $ai){
        $data=$request->validate(['question'=>'required|string|max:500','external'=>'sometimes|boolean','context'=>'nullable|in:department,program,subject,knowledge']);
        return response()->json($ai->answer($data['question'],(bool)($data['external']??false),$data['context']??null))->header('Cache-Control','no-store, private');
    }
}
