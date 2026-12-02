<?php
namespace App\Services\Robot;

use Illuminate\Support\Facades\{Cache,Crypt,DB,Http,Schema};
use Throwable;

/** Fixed destinations only; never accept a user-supplied URL or forward credentials across hosts. */
final class AiProviderManager
{
    public const URLS = [
        'openai'=>'https://api.openai.com/v1',
        'gemini'=>'https://generativelanguage.googleapis.com/v1beta/openai',
        'groq'=>'https://api.groq.com/openai/v1',
        'deepseek'=>'https://api.deepseek.com/v1',
        'openrouter'=>'https://openrouter.ai/api/v1',
        'ollama'=>'http://127.0.0.1:11434/v1',
    ];
    public function profiles(): array
    {
        if (Schema::hasTable('robot_ai_providers')) {
            $rows=DB::table('robot_ai_providers')->orderBy('priority')->orderBy('id')->get();
            if ($rows->isNotEmpty()) return $rows->map(fn($r)=>(array)$r)->all();
        }
        $provider=config('robot_ai.provider','openai');
        return isset(self::URLS[$provider]) && config('robot_ai.model') && ($provider==='ollama'||config('robot_ai.api_key')) ? [[
            'id'=>null,'name'=>'ENV','provider'=>$provider,'model'=>config('robot_ai.model'),'enabled'=>true,'native_tools'=>true,'priority'=>0,'api_key_encrypted'=>null,
        ]] : [];
    }
    public function configured(): bool
    {
        return (bool) config('robot_ai.enabled') && count(array_filter($this->profiles(),fn($p)=>$p['enabled']))>0;
    }
    public function request(array $p,string $path,array $payload=[]): array
    {
        try {
            $base=self::URLS[$p['provider']]??null;
            if(!$base||!in_array($path,['models','chat/completions'],true))return ['status'=>0,'code'=>'invalid_provider'];
            $key=$p['id']===null?config('robot_ai.api_key'):($p['api_key_encrypted']?Crypt::decryptString($p['api_key_encrypted']):null);
            if(!$key&&$p['provider']!=='ollama')return ['status'=>0,'code'=>'missing_key'];
            $http=Http::acceptJson()->connectTimeout(3)->timeout(10)->withOptions(['allow_redirects'=>false]);
            if($key)$http=$http->withToken($key);
            if($path==='models')$r=$http->get($base.'/models');
            else {
                $payload['model']=$p['model'];
                if($p['provider']!=='openai')unset($payload['parallel_tool_calls']);
                $r=$http->post($base.'/chat/completions',$payload);
            }
            if(!$r->successful()){
                $code=$r->json('error.code');
                $safe=in_array($code,['credit_balance_exhausted','insufficient_quota','rate_limit_exceeded','model_not_found','invalid_api_key'],true)?$code:($r->status()===402?'credit_balance_exhausted':'provider_error');
                return ['status'=>$r->status(),'code'=>$safe];
            }
            return ['status'=>$r->status(),'data'=>$r->json()];
        } catch(Throwable $e){return ['status'=>0,'code'=>'connection_failed'];}
    }
    public function complete(array $payload,bool $tools=false): ?array
    {
        if(!config('robot_ai.enabled'))return null;
        $attempts=0;
        foreach($this->profiles() as $p){
            if(!$p['enabled']||($tools&&!$p['native_tools']))continue;
            $cacheKey='robot-ai:cooldown:'.hash('sha256',json_encode([$p['id'],$p['provider'],$p['model'],$p['api_key_encrypted']??null]));
            if(Cache::has($cacheKey))continue;
            if(++$attempts>2)break;
            $r=$this->request($p,'chat/completions',$payload);
            if(isset($r['data']['choices'][0]['message'])&&is_array($r['data']['choices'][0]['message']))return ['data'=>$r['data'],'provider'=>$p['provider'],'model'=>is_string($r['data']['model']??null)?mb_substr($r['data']['model'],0,160):null];
            if(in_array($r['status'],[401,402,403,404,429,500,502,503,504,0],true))Cache::put($cacheKey,true,now()->addSeconds(in_array($r['code']??'',['credit_balance_exhausted','insufficient_quota'],true)?300:30));
        }
        return null;
    }
}
