<?php
namespace App\Http\Controllers\Admin\Robot;
use App\Http\Controllers\Controller;
use App\Services\Robot\AiProviderManager;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{Crypt,DB};
use Illuminate\Validation\Rule;
final class AiProviderController extends Controller {
    private function profile(int $id):array { $p=DB::table('robot_ai_providers')->find($id);abort_unless($p,404);return (array)$p; }
    public function index(){return response()->json(DB::table('robot_ai_providers')->orderBy('priority')->orderBy('id')->get()->map(function($p){$p->has_key=(bool)$p->api_key_encrypted;unset($p->api_key_encrypted);return $p;}))->header('Cache-Control','no-store, private');}
    public function save(Request $r,?int $id=null){
        $old=$id?$this->profile($id):null;
        $validator=\Illuminate\Support\Facades\Validator::make($r->all(),['name'=>'required|string|max:80','provider'=>['required',Rule::in(array_keys(AiProviderManager::URLS))],'model'=>'required|string|max:160','api_key'=>'nullable|string|max:4096','enabled'=>'required|boolean','native_tools'=>'required|boolean','priority'=>'required|integer|min:1|max:999']);
        if($validator->fails())return response()->json(['message'=>'กรุณาตรวจสอบข้อมูลที่กรอก'],422);
        $v=$validator->validated();
        $key=$v['api_key']??null;unset($v['api_key']);
        $encrypted=$key?Crypt::encryptString($key):(($old&&$old['provider']===$v['provider'])?$old['api_key_encrypted']:null);
        if($v['provider']==='ollama')$encrypted=null;
        if($v['provider']!=='ollama'&&!$encrypted)return response()->json(['message'=>'กรุณาระบุ API Key'],422);
        $v['api_key_encrypted']=$encrypted;$v['updated_at']=now();
        if($id)DB::table('robot_ai_providers')->where('id',$id)->update($v);else {$v['created_at']=now();$id=DB::table('robot_ai_providers')->insertGetId($v);}
        return response()->json(['id'=>$id])->header('Cache-Control','no-store, private');
    }
    public function models(int $id,AiProviderManager $m){$r=$m->request($this->profile($id),'models');$models=[];foreach($r['data']['data']??[] as $row){if(is_string($row['id']??null))$models[]=mb_substr($row['id'],0,160);}sort($models);return response()->json(['status'=>$r['status'],'code'=>$r['code']??null,'models'=>array_slice(array_values(array_unique($models)),0,1000)])->header('Cache-Control','no-store, private');}
    public function probe(Request $r,int $id,AiProviderManager $m){
        $r->validate(['tools'=>'sometimes|boolean']);$tools=$r->boolean('tools');
        $payload=['messages'=>[['role'=>'user','content'=>$tools?'Call the ping tool with no arguments.':'Reply OK.']]];
        if($tools){$payload['tools']=[['type'=>'function','function'=>['name'=>'ping','description'=>'Test only','parameters'=>['type'=>'object','properties'=>(object)[]]]]];$payload['tool_choice']='required';}
        $result=$m->request($this->profile($id),'chat/completions',$payload);$message=$result['data']['choices'][0]['message']??[];
        return response()->json(['status'=>$result['status'],'code'=>$result['code']??null,'model'=>$result['data']['model']??null,'ok'=>$tools?($message['tool_calls'][0]['function']['name']??null)==='ping':is_string($message['content']??null)])->header('Cache-Control','no-store, private');
    }
}
