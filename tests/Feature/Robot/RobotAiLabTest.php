<?php
namespace Tests\Feature\Robot;
use App\Models\User;
use App\Services\Robot\RobotAiService;
use App\Services\Robot\PublicKnowledgeRetrieval;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Http;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;
final class RobotAiLabTest extends TestCase
{
    protected function setUp(): void {
        parent::setUp();
        if(config('database.default')!=='sqlite'||config('database.connections.sqlite.database')!==':memory:'||DB::connection()->getDriverName()!=='sqlite'||DB::connection()->getDatabaseName()!==':memory:')$this->markTestSkipped('Only isolated SQLite :memory: tests are permitted.');
        config(['cache.default'=>'array','permission.cache.store'=>'array','session.driver'=>'array','robot_ai.enabled'=>false,'robot_ai.provider'=>'openai','robot_ai.native_tools'=>false]);app(PermissionRegistrar::class)->forgetCachedPermissions();$this->withoutVite();
        Schema::create('users',function(Blueprint $t){$t->id();$t->string('name');$t->string('username');$t->string('email')->nullable();$t->string('password');$t->timestamps();});
        foreach(['create_permission_tables','add_display_fields_to_roles_table','add_display_and_group_to_permissions_table','create_robot_knowledge_items_table','add_robot_knowledge_management_fields'] as $suffix){$files=glob(database_path('migrations/*_'.$suffix.'.php'))?:[];$this->assertCount(1,$files);(require $files[0])->up();}
        // Do not install a catch-all fake before the test-specific stubs.
        Http::fake([]);
        Http::preventStrayRequests();
    }
    private function actor(bool $permission=true,string $role='programmer'):User{
        $u=User::create(['name'=>'Fixture','username'=>'fixture-'.uniqid(),'password'=>'unused']);$u->assignRole(Role::findOrCreate($role,'web'));if($permission)$u->givePermissionTo(Permission::findOrCreate('robot.ai-lab.use','web'));return $u;
    }
    private function item(array $extra=[]):int{
        $id=DB::table('users')->insertGetId(['name'=>'Reviewer','username'=>'reviewer-'.uniqid(),'password'=>'unused']);
        return DB::table('robot_knowledge_items')->insertGetId(array_merge(['slug'=>'fixture-'.uniqid(),'kind'=>'faq','title'=>'การสมัครนักศึกษาใหม่','answer'=>'สมัครที่งานทะเบียน','status'=>'published','visibility'=>'public','reviewed_by'=>$id,'published_by'=>$id,'reviewed_at'=>now(),'published_at'=>now(),'created_at'=>now(),'updated_at'=>now()],$extra));
    }
    public function test_guest_denied():void {$this->postJson('/admin/robot/ai-lab/ask',['question'=>'สมัคร'])->assertUnauthorized();}
    public function test_permission_required():void {$this->actingAs($this->actor(false))->postJson('/admin/robot/ai-lab/ask',['question'=>'สมัคร'])->assertForbidden();}
    public function test_role_required():void {$this->actingAs($this->actor(true,'teacher'))->postJson('/admin/robot/ai-lab/ask',['question'=>'สมัคร'])->assertForbidden();}
    public function test_public_retrieval_and_no_external_by_default():void {$this->item();$r=$this->actingAs($this->actor())->postJson('/admin/robot/ai-lab/ask',['question'=>'การสมัครนักศึกษาใหม่']);$r->assertOk()->assertJsonPath('mode','local_retrieval')->assertJsonPath('sources.0.title','การสมัครนักศึกษาใหม่');Http::assertNothingSent();}
    public function test_draft_internal_and_future_excluded():void {$this->item(['status'=>'draft']);$this->item(['visibility'=>'internal']);$this->item(['published_at'=>now()->addDay()]);$this->item(['reviewed_at'=>null]);$r=app(RobotAiService::class)->answer('การสมัครนักศึกษาใหม่');$this->assertSame('no_match',$r['mode']);}
    public function test_private_handoff_has_no_evidence():void {$this->item();$r=app(RobotAiService::class)->answer('ผมขาดเรียนกี่ครั้ง',true);$this->assertSame('private_handoff',$r['mode']);$this->assertSame([],$r['sources']);Http::assertNothingSent();}
    public function test_withdrawal_is_immediate():void {$id=$this->item();$ai=app(RobotAiService::class);$this->assertSame('local_retrieval',$ai->answer('การสมัครนักศึกษาใหม่')['mode']);DB::table('robot_knowledge_items')->where('id',$id)->update(['status'=>'draft']);$this->assertSame('no_match',$ai->answer('การสมัครนักศึกษาใหม่')['mode']);}
    public function test_provider_failure_falls_back():void {$this->item();config(['robot_ai.enabled'=>true,'robot_ai.api_key'=>'fixture-key','robot_ai.model'=>'fixture-model']);Http::fake(['api.openai.com/*'=>Http::response([],503)]);$r=app(RobotAiService::class)->answer('การสมัครนักศึกษาใหม่',true);$this->assertSame('local_fallback',$r['mode']);Http::assertSentCount(1);$this->assertSame(503,Http::recorded()->first()[1]->status());}
    public function test_thai_vector_similarity():void {$s=app(PublicKnowledgeRetrieval::class);$v=$s->vector('สมัครเรียน');$this->assertEqualsWithDelta(1,$s->similarity($v,$v),0.001);$this->assertSame(0.0,$s->similarity($v,[]));}
    public function test_thai_catalog_listing_without_title_match():void
    {
        foreach (['create_robot_data_source_policies_table','create_robot_public_source_approvals_table','create_robot_public_entries_table'] as $suffix) {
            $files=glob(database_path('migrations/*_'.$suffix.'.php'))?:[];
            $this->assertCount(1,$files); (require $files[0])->up();
        }
        Schema::create('departments',function(Blueprint $t){$t->id();$t->string('code');$t->string('name_th');$t->boolean('is_active')->default(true);$t->timestamps();});
        $u=$this->actor();
        DB::table('robot_data_source_policies')->insert(['source_key'=>'departments','requested'=>true,'revision'=>1,'updated_by'=>$u->id,'created_at'=>now(),'updated_at'=>now()]);
        DB::table('robot_public_source_approvals')->insert(['source_key'=>'departments','policy_revision'=>1,'contract_version'=>1,'approved_by'=>$u->id,'approved_at'=>now()]);
        DB::table('departments')->insert([
            ['code'=>'100','name_th'=>'สามัญสัมพันธ์','is_active'=>true,'updated_at'=>now()],
            ['code'=>'201','name_th'=>'การบัญชี','is_active'=>true,'updated_at'=>now()],
            ['code'=>'999','name_th'=>'ไม่เผยแพร่','is_active'=>false,'updated_at'=>now()],
        ]);
        $ai=app(RobotAiService::class);
        foreach (['วิทยาลัยมีแผนกอะไรบ้าง','แผนกวิชา','แผนก','แผนกวิชา ครับ'] as $question) {
            $r=$ai->answer($question);
            $this->assertSame('local_retrieval',$r['mode']);
            $this->assertSame('list',$r['intent']);
            $this->assertSame(['สามัญสัมพันธ์','การบัญชี'],array_column($r['sources'],'title'));
        }
        $this->assertSame('search',$ai->answer('แผนกการบัญชี')['intent']);
        DB::table('robot_public_source_approvals')->delete();
        $this->assertSame('no_match',$ai->answer('วิทยาลัยมีแผนกอะไรบ้าง')['mode']);
    }

    public function test_catalog_counts_use_full_approved_total_not_page_limit(): void
    {
        foreach (['create_robot_data_source_policies_table','create_robot_public_source_approvals_table','create_robot_public_entries_table'] as $suffix) {
            $files=glob(database_path('migrations/*_'.$suffix.'.php'))?:[];
            $this->assertCount(1,$files); (require $files[0])->up();
        }
        $u=$this->actor();
        foreach (['departments'=>'code','programs'=>'code','subjects'=>'subject_code'] as $table=>$code) {
            Schema::create($table,function(Blueprint $t) use($table,$code){$t->id();$t->string($code);$t->string('name_th');if($table==='subjects')$t->string('status');else $t->boolean('is_active');$t->timestamps();});
            DB::table('robot_data_source_policies')->insert(['source_key'=>$table,'requested'=>true,'revision'=>1,'updated_by'=>$u->id,'created_at'=>now(),'updated_at'=>now()]);
            DB::table('robot_public_source_approvals')->insert(['source_key'=>$table,'policy_revision'=>1,'contract_version'=>1,'approved_by'=>$u->id,'approved_at'=>now()]);
            for($i=1;$i<=306;$i++) DB::table($table)->insert([$code=>sprintf('%04d',$i),'name_th'=>'ทดสอบ '.$i,'updated_at'=>now(),...($table==='subjects'?['status'=>$i===306?'inactive':'active']:['is_active'=>$i!==306])]);
        }
        $ai=app(RobotAiService::class);
        foreach(['มีกี่สาขา'=>'program','มีทั้งหมดกี่สาขาวิชา'=>'program','จำนวนแผนกทั้งหมด'=>'department','วิทยาลัยมีกี่รายวิชา'=>'subject'] as $question=>$type){
            $r=$ai->answer($question,true);$this->assertSame('count',$r['intent']);$this->assertSame(305,$r['totals'][$type]);$this->assertStringContainsString('305',$r['answer']);
        }
        $r=$ai->answer('มีสาขาอะไรบ้าง');$this->assertSame('list',$r['intent']);$this->assertCount(8,$r['sources']);$this->assertSame(305,$r['totals']['program']);$this->assertTrue($r['truncated']);
        foreach (['สาขา'=>'program','สาขาวิชา'=>'program','รายวิชา'=>'subject','วิชาเรียน'=>'subject'] as $question=>$type) {
            $r=$ai->answer($question);$this->assertSame('list',$r['intent']);$this->assertSame(305,$r['totals'][$type]);$this->assertCount(8,$r['sources']);
        }
        $r=$ai->answer('มีกี่สาขาในแผนกบัญชี');$this->assertSame('clarify',$r['intent']);$this->assertSame([],$r['totals']);
        DB::table('robot_public_source_approvals')->where('source_key','programs')->delete();
        $r=$ai->answer('มีกี่สาขา');$this->assertSame(0,$r['totals']['program']);
        $this->assertSame('no_match',$ai->answer('สาขาวิชา')['mode']);
        Http::assertNothingSent();
    }

    private function nativeConfig(): void
    {
        config(['robot_ai.enabled'=>true,'robot_ai.native_tools'=>true,'robot_ai.api_key'=>'fixture-key','robot_ai.model'=>'fixture-model']);
    }
    private function toolReply(string $name, array $args): array
    {
        return ['choices'=>[['message'=>['tool_calls'=>[['id'=>'fixture-call','type'=>'function','function'=>['name'=>$name,'arguments'=>json_encode((object)$args,JSON_UNESCAPED_UNICODE)]]]]]]];
    }
    public function test_native_knowledge_tool_reads_only_public_evidence(): void
    {
        $this->nativeConfig();$this->item();$this->item(['visibility'=>'internal','title'=>'ความลับ']);
        Http::fake(['api.openai.com/*'=>Http::sequence()->push($this->toolReply('public_knowledge',['query'=>'การสมัครนักศึกษาใหม่']))->push(['choices'=>[['message'=>['content'=>'สมัครที่งานทะเบียน']]]])]);
        $r=app(RobotAiService::class)->answer('อยากมาเรียนที่นี่ต้องทำอย่างไร',true);
        $this->assertSame('native_tools',$r['engine']);$this->assertSame('knowledge',$r['context']);$this->assertSame('llm_summary',$r['mode']);$this->assertCount(1,$r['sources']);
        Http::assertSentCount(2);
    }
    public function test_native_unknown_tool_falls_back_without_execution(): void
    {
        $this->nativeConfig();$this->item();
        Http::fake(['api.openai.com/*'=>Http::response($this->toolReply('run_sql',['query'=>'select * from users']))]);
        $r=app(RobotAiService::class)->answer('การสมัครนักศึกษาใหม่',true);
        $this->assertSame('local_fallback',$r['engine']);$this->assertSame('local_retrieval',$r['mode']);Http::assertSentCount(1);
    }
    public function test_native_private_input_never_sent_and_private_tool_handoff(): void
    {
        $this->nativeConfig();
        Http::fake(['api.openai.com/*'=>Http::response($this->toolReply('private_handoff',[]))]);
        $ai=app(RobotAiService::class);$r=$ai->answer('ผมขาดเรียนกี่ครั้ง',true);$this->assertSame('private_handoff',$r['mode']);Http::assertNothingSent();
        $r=$ai->answer('ขอรายละเอียดของเพื่อน',true);$this->assertSame('private_handoff',$r['mode']);$this->assertSame([],$r['sources']);Http::assertSentCount(1);
    }
    public function test_native_catalog_count_and_context_use_current_approval(): void
    {
        foreach(['create_robot_data_source_policies_table','create_robot_public_source_approvals_table','create_robot_public_entries_table'] as $suffix){$files=glob(database_path('migrations/*_'.$suffix.'.php'))?:[];$this->assertCount(1,$files);(require $files[0])->up();}
        Schema::create('departments',function(Blueprint $t){$t->id();$t->string('code');$t->string('name_th');$t->boolean('is_active');$t->timestamps();});
        $u=$this->actor();DB::table('robot_data_source_policies')->insert(['source_key'=>'departments','requested'=>true,'revision'=>1,'updated_by'=>$u->id,'created_at'=>now(),'updated_at'=>now()]);
        DB::table('robot_public_source_approvals')->insert(['source_key'=>'departments','policy_revision'=>1,'contract_version'=>1,'approved_by'=>$u->id,'approved_at'=>now()]);
        DB::table('departments')->insert([['code'=>'100','name_th'=>'สามัญสัมพันธ์','is_active'=>true,'updated_at'=>now()],['code'=>'999','name_th'=>'ไม่เผยแพร่','is_active'=>false,'updated_at'=>now()]]);
        $this->nativeConfig();Http::fake(['api.openai.com/*'=>Http::response($this->toolReply('public_catalog',['type'=>'department','operation'=>'count','query'=>'']))]);
        $ai=app(RobotAiService::class);$r=$ai->answer('แล้วมีกี่แห่ง',true,'department');$this->assertSame(1,$r['totals']['department']);$this->assertSame('native_tools',$r['engine']);
        $r=$ai->answer('แล้วมีกี่แห่ง',false,'department');$this->assertSame(1,$r['totals']['department']);
        DB::table('robot_public_source_approvals')->delete();$r=$ai->answer('แล้วมีกี่แห่ง',true,'department');$this->assertSame(0,$r['totals']['department']);Http::assertSentCount(2);
    }

    private function providerFixture(): void
    {
        $files=glob(database_path('migrations/*_create_robot_ai_providers_table.php'))?:[];
        $this->assertCount(1,$files);(require $files[0])->up();
        config(['robot_ai.enabled'=>true,'robot_ai.provider'=>'openai','robot_ai.native_tools'=>false]);
    }
    private function providerRow(string $provider,int $priority,bool $enabled=true):int
    {
        return DB::table('robot_ai_providers')->insertGetId(['name'=>$provider,'provider'=>$provider,'model'=>'fixture-model','api_key_encrypted'=>\Illuminate\Support\Facades\Crypt::encryptString('fixture-'.$provider),'priority'=>$priority,'enabled'=>$enabled,'native_tools'=>true,'created_at'=>now(),'updated_at'=>now()]);
    }
    public function test_provider_credit_exhaustion_falls_back_without_retry():void
    {
        $this->providerFixture();$this->item();$this->providerRow('openai',1);$this->providerRow('groq',2);
        Http::fake(['api.openai.com/*'=>Http::response(['error'=>['code'=>'credit_balance_exhausted']],429),'api.groq.com/*'=>Http::response(['model'=>'actual-fixture','choices'=>[['message'=>['content'=>'สมัครที่งานทะเบียน']]]])]);
        $ai=app(RobotAiService::class);$r=$ai->answer('การสมัครนักศึกษาใหม่',true);$this->assertSame('groq',$r['summary_provider']);$this->assertSame('actual-fixture',$r['summary_model']);
        $ai->answer('การสมัครนักศึกษาใหม่',true);Http::assertSentCount(3);
        $this->assertSame([429,200,200],Http::recorded()->map(fn($pair)=>$pair[1]->status())->all());
    }
    public function test_disabled_profiles_never_send_even_with_env_key():void
    {
        $this->providerFixture();$this->item();$this->providerRow('openai',1,false);config(['robot_ai.api_key'=>'env-key','robot_ai.model'=>'env-model']);
        $this->assertSame('local_retrieval',app(RobotAiService::class)->answer('การสมัครนักศึกษาใหม่',true)['mode']);Http::assertNothingSent();
    }
    public function test_provider_management_requires_permission_and_programmer():void
    {
        $this->providerFixture();$this->actingAs($this->actor())->getJson('/admin/robot/ai-providers')->assertForbidden();
        $u=$this->actor(true,'admin');$u->givePermissionTo(Permission::findOrCreate('robot.ai-providers.manage','web'));$this->actingAs($u)->getJson('/admin/robot/ai-providers')->assertForbidden();
    }
    public function test_provider_key_is_encrypted_and_not_returned():void
    {
        $this->providerFixture();$u=$this->actor();$u->givePermissionTo(Permission::findOrCreate('robot.ai-providers.manage','web'));$this->actingAs($u);
        $this->postJson('/admin/robot/ai-providers',['name'=>'Fixture','provider'=>'groq','model'=>'fixture','api_key'=>'fixture-secret','enabled'=>false,'native_tools'=>false,'priority'=>1])->assertOk();
        $row=DB::table('robot_ai_providers')->first();$this->assertNotSame('fixture-secret',$row->api_key_encrypted);$this->assertSame('fixture-secret',\Illuminate\Support\Facades\Crypt::decryptString($row->api_key_encrypted));
        $this->getJson('/admin/robot/ai-providers')->assertOk()->assertJsonPath('0.has_key',true)->assertJsonMissingPath('0.api_key_encrypted');
    }
    public function test_provider_rejects_arbitrary_destination():void
    {
        $this->providerFixture();$u=$this->actor();$u->givePermissionTo(Permission::findOrCreate('robot.ai-providers.manage','web'));$this->actingAs($u);
        $this->postJson('/admin/robot/ai-providers',['name'=>'Fixture','provider'=>'http://localhost','model'=>'fixture','api_key'=>'fixture-secret','enabled'=>true,'native_tools'=>true,'priority'=>1])->assertStatus(422);Http::assertNothingSent();
    }
    public function test_deepseek_provider_save_and_402_fallback_cooldown():void
    {
        $this->providerFixture();$this->item();$u=$this->actor();$u->givePermissionTo(Permission::findOrCreate('robot.ai-providers.manage','web'));$this->actingAs($u);
        $this->postJson('/admin/robot/ai-providers',['name'=>'DeepSeek Primary','provider'=>'deepseek','model'=>'deepseek-chat','api_key'=>'fixture-deepseek','enabled'=>true,'native_tools'=>false,'priority'=>1])->assertOk();
        $this->providerRow('groq',2);
        Http::fake(['api.deepseek.com/*'=>Http::response(['error'=>['message'=>'Insufficient Balance']],402),'api.groq.com/*'=>Http::response(['model'=>'groq-fallback','choices'=>[['message'=>['content'=>'สมัครที่งานทะเบียน']]]])]);
        $ai=app(RobotAiService::class);$r=$ai->answer('การสมัครนักศึกษาใหม่',true);$this->assertSame('groq',$r['summary_provider']);$this->assertSame('groq-fallback',$r['summary_model']);
        $ai->answer('การสมัครนักศึกษาใหม่',true);Http::assertSentCount(3);
        $this->assertSame([402,200,200],Http::recorded()->map(fn($pair)=>$pair[1]->status())->all());
    }
    public function test_greeting_uses_external_ai_in_authorized_lab():void
    {
        $this->providerFixture();$this->providerRow('groq',1);
        Http::fake(['api.groq.com/*'=>Http::response(['model'=>'groq-chat','choices'=>[['message'=>['content'=>"### สวัสดีครับ\n**ยินดีให้บริการ**\n* ตรวจกลุ่มเสี่ยง\n* ดูตารางสอน"]]]])]);
        $r=$this->actingAs($this->actor())->postJson('/admin/robot/ai-lab/ask',['question'=>'สวัสดีครับ ช่วยอะไรได้บ้าง','external'=>true]);
        $r->assertOk()->assertJsonPath('mode','llm_chat')->assertJsonPath('summary_provider','groq')->assertJsonPath('answer',"สวัสดีครับ\nยินดีให้บริการ\n• ตรวจกลุ่มเสี่ยง\n• ดูตารางสอน");
    }
}
