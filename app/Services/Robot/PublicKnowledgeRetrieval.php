<?php
namespace App\Services\Robot;

final class PublicKnowledgeRetrieval
{
    public function __construct(private RobotPublicReadService $read) {}

    // Sparse character n-gram vectors: no tokenization dependency for Thai.
    public function vector(string $text): array
    {
        $text = mb_strtolower($text, 'UTF-8');
        $text = preg_replace('/[^\p{L}\p{M}\p{N}]+/u', '', $text) ?? '';
        $chars = preg_split('//u', mb_substr($text, 0, 4000), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $v = [];
        foreach ([2, 3] as $n) {
            for ($i=0; $i+$n<=count($chars); $i++) {
                $key = implode('', array_slice($chars, $i, $n));
                $v[$key] = ($v[$key] ?? 0) + 1;
            }
        }
        return $v;
    }

    public function similarity(array $a, array $b): float
    {
        $dot=0; $aa=0; $bb=0;
        foreach($a as $k=>$v){$dot += $v*($b[$k]??0); $aa += $v*$v;}
        foreach($b as $v){$bb += $v*$v;}
        return $aa && $bb ? $dot/sqrt($aa*$bb) : 0.0;
    }

    // Only call existing allowlisted public read services. Never accept SQL or table names.
    public function retrieve(string $question, ?string $forcedType = null, ?string $forcedIntent = null): array
    {
        $types=[];
        foreach(['department'=>'/แผนก|department/iu','program'=>'/สาขา|program/iu','subject'=>'/รายวิชา|วิชาเรียน|subject/iu'] as $type=>$pattern){
            if(preg_match($pattern,$question)) $types[]=$type;
        }
        // Only unqualified catalog totals are supported; never mistake a filtered count for a global count.
        $count=(bool)preg_match('/กี่|จำนวน|count|how many/iu',$question);
        $entity='(?:แผนก(?:วิชา)?|สาขา(?:วิชา)?|รายวิชา|วิชาเรียน)';
        $plainCount=(bool)preg_match('/^(?:วิทยาลัย(?:นี้)?|สถานศึกษา(?:นี้)?)?\s*(?:เปิดสอน|เปิด|มี)?\s*(?:ทั้งหมด|รวม)?\s*(?:กี่'.$entity.'|จำนวน(?:ของ)?'.$entity.'(?:ทั้งหมด)?|'.$entity.'(?:มี)?(?:ทั้งหมด)?กี่(?:แห่ง|รายการ|วิชา|สาขา|แผนก)?)(?:ทั้งหมด|รวม|แล้ว)?\s*(?:ครับ|คะ|ค่ะ)?[?？\s]*$/u',trim($question));
        $listing=(bool)preg_match('/อะไรบ้าง|อะไรมั่ง|มีอะไร|ทั้งหมด|รายชื่อ|รายการ|list/iu',$question);
        // Bare catalog names (typed, dictated or suggested) mean an unqualified list.
        // Do not broaden specific-name searches into a full catalog listing.
        $bareCatalog=(bool)preg_match('/^(?:'.$entity.'|department|program|subject)s?\s*(?:ครับ|ค่ะ|คะ)?[?？\s.!]*$/iu',trim($question));
        $intent=$count&&$types?'count':(($listing||$bareCatalog)&&$types?'list':'search');
        if($forcedType!==null){
            if(!in_array($forcedType,['department','program','subject','knowledge'],true)||!in_array($forcedIntent,['count','list','search'],true)||($forcedType==='knowledge'&&$forcedIntent!=='search'))throw new \InvalidArgumentException('Unsupported public tool');
            $types=$forcedType==='knowledge'?[]:[$forcedType];
            $intent=$forcedIntent;
            $plainCount=$intent==='count';
        }
        if($intent==='count'){
            if(!$plainCount || count($types)!==1){
                return ['sources'=>[],'tools'=>[],'truncated'=>false,'listing'=>false,'intent'=>'clarify','totals'=>[]];
            }
            $type=$types[0];
            $page=$this->read->catalog($type,1,1)->getData(true);
            return ['sources'=>[],'tools'=>['catalog.'.$type],'truncated'=>false,'listing'=>false,'intent'=>'count','totals'=>[$type=>(int)$page['meta']['total']]];
        }
        $q=$this->vector($question); $hits=[]; $truncated=false; $tools=[]; $totals=[];
        $scan=function(string $type) use (&$hits,&$truncated,&$totals,$q,$question){
            for($page=1;$page<=10;$page++){
                $result=($type==='knowledge'?$this->read->knowledge(30,null,$page):$this->read->catalog($type,30,$page))->getData(true);
                if($page===1 && $type!=='knowledge')$totals[$type]=(int)$result['meta']['total'];
                foreach($result['data'] as $row){
                    $title=(string)$row['title']; $code=(string)$row['code'];
                    $score=max($this->similarity($q,$this->vector($title.' '.($row['question']??''))),$this->similarity($q,$this->vector((string)($row['description']??'')))*0.8);
                    if(mb_strlen($title)>=3 && mb_stripos($question,$title)!==false)$score=max($score,0.95);
                    if(mb_strlen($code)>=3 && mb_stripos($question,$code)!==false)$score=max($score,0.95);
                    $hits[]=['type'=>$type,'code'=>$code,'title'=>$title,'text'=>mb_substr((string)($row['description']??''),0,2000),'source'=>(string)$row['source'],'score'=>round($score,4)];
                }
                if($page >= $result['meta']['last_page'])break;
                if($page===10)$truncated=true;
            }
        };
        if($intent!=='list' && ($forcedType===null || $forcedType==='knowledge')){$tools[]='knowledge.search';$scan('knowledge');}
        foreach($types as $type){$tools[]='catalog.'.$type;$scan($type);}
        usort($hits,fn($a,$b)=>$b['score']<=>$a['score']);
        $ranked=array_values(array_filter($hits,fn($h)=>$h['score']>=0.16));
        // For explicit listing requests, show a bounded list, not invented descriptions.
        if($intent==='list'){
            $ranked=array_values(array_filter($hits,fn($h)=>in_array($h['type'],$types,true)));
            usort($ranked,fn($a,$b)=>strcmp($a['type'].$a['code'],$b['type'].$b['code']));
        }
        return ['sources'=>array_slice($ranked,0,8),'tools'=>$tools,'truncated'=>$truncated||count($ranked)>8,'listing'=>$intent==='list','intent'=>$intent,'totals'=>$totals];
    }
}
