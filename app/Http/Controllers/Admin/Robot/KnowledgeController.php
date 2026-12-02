<?php
namespace App\Http\Controllers\Admin\Robot;
use App\Http\Controllers\Controller;
use App\Services\Robot\KnowledgeImportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
class KnowledgeController extends Controller {
    private const TABLE='robot_knowledge_items';
    private function fields(Request $r): array {
        return $r->validate(['kind'=>'required|in:faq,announcement,news,article','title'=>'required|string|max:255','question'=>'nullable|string|max:5000','answer'=>'required|string|max:50000','source_label'=>'nullable|string|max:255','category'=>'nullable|string|max:100','tags'=>'nullable|string|max:255','visibility'=>'required|in:public,internal']);
    }
    private function reset(): array {return ['status'=>'draft','reviewed_by'=>null,'reviewed_at'=>null,'published_by'=>null,'published_at'=>null];}
    private function query(){return DB::table(self::TABLE);}
    private function row(int $id){$row=$this->query()->where('id',$id)->first();abort_unless($row,404);return $row;}
    private function mutate(Request $r,int $id,callable $fn): void {
        $v=$r->validate(['revision'=>'required|integer|min:1']);
        DB::transaction(function()use($r,$id,$fn,$v){
            $row=$this->query()->where('id',$id)->lockForUpdate()->first();abort_unless($row,404);
            if((int)$row->revision!==(int)$v['revision'])throw ValidationException::withMessages(['revision'=>'ข้อมูลเปลี่ยนแล้ว กรุณาโหลดใหม่']);
            $data=$fn($row);if($data!==null)$this->query()->where('id',$id)->update(array_merge($data,['revision'=>$row->revision+1,'updated_at'=>now()]));
        });
    }
    private function done(){return back()->with('success','บันทึกข้อมูลเรียบร้อย');}
    public function index(Request $r){
        $q=$this->query()->select(['id','slug','kind','title','question','answer','source_label','category','tags','visibility','revision','status','media_name','updated_at']);
        $search=trim((string)($r->validate(['q'=>'nullable|string|max:100'])['q']??''));
        if($search!=='')$q->where(fn($b)=>$b->where('title','like','%'.$search.'%')->orWhere('category','like','%'.$search.'%')->orWhere('tags','like','%'.$search.'%'));
        $abilities=[];foreach(['manage','review','publish'] as $a)$abilities[$a]=$r->user()->can('robot.knowledge.'.$a);
        return Inertia::render('Robot/Knowledge/Index',['items'=>$q->orderByDesc('id')->paginate(15)->withQueryString(),'search'=>$search,'abilities'=>$abilities]);
    }
    private function insert(array $data): void {$this->query()->insert(array_merge($data,$this->reset(),['slug'=>'knowledge-'.Str::uuid(),'revision'=>1,'created_at'=>now(),'updated_at'=>now()]));}
    public function store(Request $r){$this->insert($this->fields($r));return $this->done();}
    public function update(Request $r,int $id){$data=$this->fields($r);$this->mutate($r,$id,fn($row)=>array_merge($data,$this->reset()));return $this->done();}
    public function review(Request $r,int $id){$this->mutate($r,$id,function($row)use($r){abort_unless($row->status==='draft',422);return ['status'=>'reviewed','reviewed_by'=>$r->user()->id,'reviewed_at'=>now()];});return $this->done();}
    public function publish(Request $r,int $id){$this->mutate($r,$id,function($row)use($r){abort_unless($row->status==='reviewed' && $row->reviewed_by && $row->reviewed_at,422);return ['status'=>$row->visibility==='public'?'published':'internal_published','published_by'=>$r->user()->id,'published_at'=>now()];});return $this->done();}
    public function withdraw(Request $r,int $id){$this->mutate($r,$id,fn($row)=>$this->reset());return $this->done();}
    public function destroy(Request $r,int $id){$old=null;$this->mutate($r,$id,function($row)use(&$old){abort_unless($row->status==='draft',422);$old=$row->media_path;$this->query()->where('id',$row->id)->delete();return null;});if($old)Storage::disk('local')->delete($old);return $this->done();}
    public function import(Request $r,KnowledgeImportService $reader){$r->validate(['file'=>'required|file|max:2048|mimes:txt,csv,pdf,docx,xlsx']);$file=$r->file('file');$this->insert(['kind'=>'article','title'=>Str::limit(pathinfo($file->getClientOriginalName(),PATHINFO_FILENAME),250,''),'answer'=>$reader->text($file),'source_label'=>Str::limit($file->getClientOriginalName(),250,''),'visibility'=>'internal']);return $this->done();}
    public function media(Request $r,int $id){
        $r->validate(['file'=>'required|file|max:5120|mimes:jpg,jpeg,png,pdf,docx,xlsx,txt,csv','revision'=>'required|integer|min:1']);
        $file=$r->file('file');$path=$file->store('robot-knowledge','local');abort_unless($path,500);$old=null;
        try{$this->mutate($r,$id,function($row)use($file,$path,&$old){abort_unless($row->status==='draft',422);$old=$row->media_path;return ['media_path'=>$path,'media_name'=>Str::limit($file->getClientOriginalName(),250,'')];});}catch(\Throwable $e){Storage::disk('local')->delete($path);throw $e;}
        if($old)Storage::disk('local')->delete($old);return $this->done();
    }
    public function download(int $id){$row=$this->row($id);abort_unless($row->media_path && Storage::disk('local')->exists($row->media_path),404);return Storage::disk('local')->download($row->media_path,'attachment-'. $id,['Cache-Control'=>'no-store, private','X-Content-Type-Options'=>'nosniff']);}
    public function export(){return response()->streamDownload(function(){ $out=fopen('php://output','w');fwrite($out,"\xEF\xBB\xBF");$columns=['slug','kind','title','question','answer','source_label','category','tags','visibility','status'];fputcsv($out,$columns);foreach($this->query()->select($columns)->orderBy('id')->cursor() as $row){fputcsv($out,array_map(function($v){$v=(string)$v;return preg_match('/^[\s]*[=+@-]|^[\t\r\n]/u',$v)?"'".$v:$v;},(array)$row));}fclose($out);},'robot-knowledge.csv',['Content-Type'=>'text/csv; charset=UTF-8','Cache-Control'=>'no-store, private']);}
}
