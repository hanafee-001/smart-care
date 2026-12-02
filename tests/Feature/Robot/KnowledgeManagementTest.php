<?php
namespace Tests\Feature\Robot;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Http\UploadedFile;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;
class KnowledgeManagementTest extends TestCase {
    private const URL='/admin/robot/knowledge';
    protected function setUp(): void {
        parent::setUp();
        if(config('database.default')!=='sqlite'||config('database.connections.sqlite.database')!==':memory:'||DB::connection()->getDriverName()!=='sqlite'||DB::connection()->getDatabaseName()!==':memory:')$this->markTestSkipped('Only isolated SQLite :memory: tests are permitted.');
        config(['cache.default'=>'array','permission.cache.store'=>'array','session.driver'=>'array']);app(PermissionRegistrar::class)->forgetCachedPermissions();$this->withoutVite();
        Schema::create('users',function(Blueprint $t){$t->id();$t->string('name');$t->string('username');$t->string('email')->nullable();$t->string('password');$t->timestamps();});
        foreach(['create_permission_tables','add_display_fields_to_roles_table','add_display_and_group_to_permissions_table','create_robot_knowledge_items_table','add_robot_knowledge_management_fields'] as $suffix){$files=glob(database_path('migrations/*_'.$suffix.'.php'))?:[];$this->assertCount(1,$files);(require $files[0])->up();}
    }
    private function actor(array $actions=['view','manage','review','publish'],string $role='programmer'): User {$u=User::create(['name'=>'Fixture','username'=>'fixture-'.uniqid(),'password'=>'unused']);$u->assignRole(Role::findOrCreate($role,'web'));foreach($actions as $a)$u->givePermissionTo(Permission::findOrCreate('robot.knowledge.'.$a,'web'));return $u;}
    private function data(array $extra=[]): array {return array_merge(['kind'=>'article','title'=>'Fixture title','answer'=>'Fixture text','visibility'=>'public','category'=>'General','tags'=>'one,two'],$extra);}
    private function draft(array $extra=[]): int {$this->postJson(self::URL,$this->data($extra))->assertRedirect();return (int)DB::table('robot_knowledge_items')->max('id');}
    private function action(int $id,string $action,int $rev){return $this->postJson(self::URL.'/'.$id.'/'.$action,['revision'=>$rev]);}
    public function test_guest_denied(): void {$this->postJson(self::URL,$this->data())->assertUnauthorized();}
    public function test_permission_and_role_required(): void {$this->actingAs($this->actor(['view']))->postJson(self::URL,$this->data())->assertForbidden();$this->actingAs($this->actor(['view','manage'],'teacher'))->postJson(self::URL,$this->data())->assertForbidden();}
    public function test_draft_ignores_forged_publication(): void {$this->actingAs($this->actor());$id=$this->draft(['status'=>'published','published_by'=>999]);$this->assertDatabaseHas('robot_knowledge_items',['id'=>$id,'status'=>'draft','published_by'=>null]);$this->getJson('/api/robot/knowledge')->assertOk()->assertJsonCount(0,'data');}
    public function test_review_then_publish_and_withdraw(): void {$this->actingAs($this->actor());$id=$this->draft();$this->action($id,'publish',1)->assertUnprocessable();$this->action($id,'review',1)->assertRedirect();$this->action($id,'publish',2)->assertRedirect();$this->getJson('/api/robot/knowledge?kind=article')->assertOk()->assertJsonPath('data.0.description','Fixture text');$this->action($id,'withdraw',3)->assertRedirect();$this->getJson('/api/robot/knowledge')->assertOk()->assertJsonCount(0,'data');}
    public function test_internal_publication_never_public(): void {$this->actingAs($this->actor());$id=$this->draft(['visibility'=>'internal']);$this->action($id,'review',1)->assertRedirect();$this->action($id,'publish',2)->assertRedirect();$this->assertDatabaseHas('robot_knowledge_items',['id'=>$id,'status'=>'internal_published']);$this->getJson('/api/robot/knowledge')->assertOk()->assertJsonCount(0,'data');}
    public function test_edit_invalidates_approval_and_stale_revision(): void {$this->actingAs($this->actor());$id=$this->draft();$this->action($id,'review',1)->assertRedirect();$this->action($id,'publish',2)->assertRedirect();$this->putJson(self::URL.'/'.$id,$this->data(['revision'=>1]))->assertUnprocessable();$this->putJson(self::URL.'/'.$id,$this->data(['revision'=>3,'answer'=>'Changed']))->assertRedirect();$this->assertDatabaseHas('robot_knowledge_items',['id'=>$id,'status'=>'draft','reviewed_by'=>null,'published_by'=>null]);$this->getJson('/api/robot/knowledge')->assertOk()->assertJsonCount(0,'data');}
    public function test_manage_does_not_grant_review_or_publish(): void {$this->actingAs($this->actor(['view','manage']));$id=$this->draft();$this->action($id,'review',1)->assertForbidden();$this->action($id,'publish',1)->assertForbidden();}
    public function test_text_import_creates_internal_draft(): void {$this->actingAs($this->actor());$file=UploadedFile::fake()->createWithContent('fixture.txt','Imported fixture text');$this->post(self::URL.'/import',['file'=>$file])->assertRedirect();$this->assertDatabaseHas('robot_knowledge_items',['status'=>'draft','visibility'=>'internal','answer'=>'Imported fixture text']);}
    public function test_media_private_and_draft_delete(): void {Storage::fake('local');$this->actingAs($this->actor());$id=$this->draft();$this->post(self::URL.'/'.$id.'/media',['revision'=>1,'file'=>UploadedFile::fake()->createWithContent('fixture.txt','Private fixture')])->assertRedirect();$path=DB::table('robot_knowledge_items')->where('id',$id)->value('media_path');Storage::disk('local')->assertExists($path);$this->get(self::URL.'/'.$id.'/media')->assertOk();$this->getJson('/api/robot/knowledge')->assertOk()->assertJsonCount(0,'data');$this->deleteJson(self::URL.'/'.$id,['revision'=>2])->assertRedirect();Storage::disk('local')->assertMissing($path);}
    public function test_export_neutralizes_formula(): void {$this->actingAs($this->actor());$this->draft(['title'=>'=1+1']);$r=$this->get(self::URL.'/export')->assertOk();$this->assertStringContainsString("'=1+1",$r->streamedContent());}
    public function test_bulk_store_creates_multiple_drafts(): void {
        $this->actingAs($this->actor());
        $this->postJson(self::URL.'/bulk',['items'=>[$this->data(['title'=>'Bulk A']),$this->data(['title'=>'Bulk B','visibility'=>'internal'])]])->assertRedirect();
        $this->assertDatabaseHas('robot_knowledge_items',['title'=>'Bulk A','status'=>'draft']);
        $this->assertDatabaseHas('robot_knowledge_items',['title'=>'Bulk B','status'=>'draft','visibility'=>'internal']);
    }
    public function test_csv_multirow_and_multi_file_import_and_template(): void {
        $this->actingAs($this->actor());
        $this->get(self::URL.'/template')->assertOk();
        $csv=UploadedFile::fake()->createWithContent('faq.csv',"kind,title,question,answer,category,tags,visibility\nfaq,หัวข้อที่ 1,ถาม 1,ตอบ 1,ทั่วไป,tag1,public\narticle,หัวข้อที่ 2,ถาม 2,ตอบ 2,ทั่วไป,tag2,internal\n");
        $txt=UploadedFile::fake()->createWithContent('note.txt','เนื้อหาจากไฟล์ข้อความ');
        $this->post(self::URL.'/import',['files'=>[$csv,$txt]])->assertRedirect();
        $this->assertDatabaseHas('robot_knowledge_items',['title'=>'หัวข้อที่ 1','answer'=>'ตอบ 1','status'=>'draft','visibility'=>'public']);
        $this->assertDatabaseHas('robot_knowledge_items',['title'=>'หัวข้อที่ 2','answer'=>'ตอบ 2','status'=>'draft','visibility'=>'internal']);
        $this->assertDatabaseHas('robot_knowledge_items',['title'=>'note','answer'=>'เนื้อหาจากไฟล์ข้อความ','status'=>'draft','visibility'=>'internal']);
    }
    public function test_bulk_visibility_review_and_publish_all(): void {
        $this->actingAs($this->actor());
        $id1=$this->draft(['title'=>'Item 1','visibility'=>'internal']);
        $id2=$this->draft(['title'=>'Item 2','visibility'=>'internal']);
        $this->postJson(self::URL.'/bulk-action',['action'=>'set_public','apply_all'=>true])->assertRedirect();
        $this->assertDatabaseHas('robot_knowledge_items',['id'=>$id1,'visibility'=>'public','status'=>'draft']);
        $this->assertDatabaseHas('robot_knowledge_items',['id'=>$id2,'visibility'=>'public','status'=>'draft']);
        $this->postJson(self::URL.'/bulk-action',['action'=>'review','ids'=>[$id1,$id2]])->assertRedirect();
        $this->postJson(self::URL.'/bulk-action',['action'=>'publish','apply_all'=>true])->assertRedirect();
        $this->assertDatabaseHas('robot_knowledge_items',['id'=>$id1,'status'=>'published']);
        $this->assertDatabaseHas('robot_knowledge_items',['id'=>$id2,'status'=>'published']);
    }
}
