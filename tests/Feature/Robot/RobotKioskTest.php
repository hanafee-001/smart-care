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
final class RobotKioskTest extends TestCase
{
    protected function setUp(): void {
        parent::setUp();
        if(config('database.default')!=='sqlite'||config('database.connections.sqlite.database')!==':memory:'||DB::connection()->getDriverName()!=='sqlite'||DB::connection()->getDatabaseName()!==':memory:')$this->markTestSkipped('Only isolated SQLite :memory: tests are permitted.');
        config(['cache.default'=>'array','permission.cache.store'=>'array','session.driver'=>'array','robot_ai.enabled'=>false,'robot_kiosk.external'=>false]);app(PermissionRegistrar::class)->forgetCachedPermissions();$this->withoutVite();
        Schema::create('users',function(Blueprint $t){$t->id();$t->string('name');$t->string('username');$t->string('email')->nullable();$t->string('password');$t->timestamps();});
        foreach(['create_permission_tables','add_display_fields_to_roles_table','add_display_and_group_to_permissions_table','create_robot_knowledge_items_table','add_robot_knowledge_management_fields'] as $suffix){$files=glob(database_path('migrations/*_'.$suffix.'.php'))?:[];$this->assertCount(1,$files);(require $files[0])->up();}
        Http::fake();
    }
    private function actor(bool $permission=true,string $role='programmer'):User{
        $u=User::create(['name'=>'Fixture','username'=>'fixture-'.uniqid(),'password'=>'unused']);$u->assignRole(Role::findOrCreate($role,'web'));if($permission)$u->givePermissionTo(Permission::findOrCreate('robot.ai-lab.use','web'));return $u;
    }
    private function item(array $extra=[]):int{
        $id=DB::table('users')->insertGetId(['name'=>'Reviewer','username'=>'reviewer-'.uniqid(),'password'=>'unused']);
        return DB::table('robot_knowledge_items')->insertGetId(array_merge(['slug'=>'fixture-'.uniqid(),'kind'=>'faq','title'=>'การสมัครนักศึกษาใหม่','answer'=>'สมัครที่งานทะเบียน','status'=>'published','visibility'=>'public','reviewed_by'=>$id,'published_by'=>$id,'reviewed_at'=>now(),'published_at'=>now(),'created_at'=>now(),'updated_at'=>now()],$extra));
    }
    public function test_guest_can_open_kiosk(): void
    {
        $this->get('/robot/kiosk')->assertOk()->assertSee('Smart Care Robot')->assertSee('csrf-token');
    }
    public function test_guest_can_ask_approved_public_knowledge(): void
    {
        $this->item();
        $this->postJson('/robot/kiosk/ask',['question'=>'การสมัครนักศึกษาใหม่'])->assertOk()->assertJsonPath('mode','local_retrieval')->assertJsonPath('sources.0.title','การสมัครนักศึกษาใหม่');
        Http::assertNothingSent();
    }
    public function test_private_request_has_no_evidence_even_if_authenticated(): void
    {
        $this->item();
        $this->actingAs($this->actor())->postJson('/robot/kiosk/ask',['question'=>'ผมขาดเรียนกี่ครั้ง','student_id'=>1,'external'=>true])->assertOk()->assertJsonPath('mode','private_handoff')->assertJsonPath('sources',[]);
        Http::assertNothingSent();
    }
    public function test_unpublished_internal_and_future_items_are_excluded(): void
    {
        $this->item(['status'=>'draft']);$this->item(['visibility'=>'internal']);$this->item(['published_at'=>now()->addDay()]);
        $this->postJson('/robot/kiosk/ask',['question'=>'การสมัครนักศึกษาใหม่'])->assertOk()->assertJsonPath('mode','no_match')->assertJsonPath('sources',[]);
    }
    public function test_client_cannot_enable_external_provider(): void
    {
        $this->item();config(['robot_ai.enabled'=>true,'robot_ai.api_key'=>'fixture-key','robot_ai.model'=>'fixture-model']);
        $this->postJson('/robot/kiosk/ask',['question'=>'การสมัครนักศึกษาใหม่','external'=>true])->assertOk()->assertJsonPath('mode','local_retrieval');Http::assertNothingSent();
    }
    public function test_invalid_question_is_rejected(): void
    {
        $this->postJson('/robot/kiosk/ask',['question'=>str_repeat('a',501)])->assertUnprocessable()->assertJsonValidationErrors('question');
        $this->postJson('/robot/kiosk/ask',['question'=>['not a string']])->assertUnprocessable()->assertJsonValidationErrors('question');
    }
    public function test_rate_limit_is_enforced(): void
    {
        $this->item();for($i=0;$i<12;$i++)$this->postJson('/robot/kiosk/ask',['question'=>'การสมัครนักศึกษาใหม่'])->assertOk();
        $this->postJson('/robot/kiosk/ask',['question'=>'การสมัครนักศึกษาใหม่'])->assertStatus(429);
    }
    public function test_kiosk_separates_guest_and_authenticated_assistant_endpoints(): void
    {
        $this->postJson('/robot/kiosk/assistant/ask',['question'=>'สวัสดีครับ'])->assertUnauthorized();
        $this->get('/robot/kiosk')->assertOk()->assertSee('data-role="guest"', false)->assertSee('data-ask="/robot/kiosk/ask"', false);
        $this->actingAs($this->actor())->get('/robot/kiosk')->assertOk()->assertSee('data-role="admin"', false)->assertSee('data-ask="/robot/kiosk/assistant/ask"', false);
    }
}
