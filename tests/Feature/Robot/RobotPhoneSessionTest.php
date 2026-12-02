<?php

namespace Tests\Feature\Robot;

use App\Models\User;
use App\Services\Robot\RobotPhoneSession;
use Illuminate\Http\Request;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Carbon\Carbon;
use Tests\TestCase;
use Spatie\Permission\PermissionRegistrar;

final class RobotPhoneSessionTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        if (config('database.default') !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:' || DB::connection()->getDriverName() !== 'sqlite' || DB::connection()->getDatabaseName() !== ':memory:') $this->markTestSkipped('Only isolated SQLite :memory: tests are permitted.');
        config(['session.driver' => 'array', 'cache.default' => 'array', 'permission.cache.store' => 'array']);
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Schema::create('users', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('username');
            $t->string('email')->nullable();
            $t->string('password');
            $t->timestamps();
        });
        foreach (['create_permission_tables', 'add_display_fields_to_roles_table', 'add_display_and_group_to_permissions_table'] as $suffix) {
            $files = glob(database_path('migrations/*_' . $suffix . '.php')) ?: [];
            $this->assertCount(1, $files);
            (require $files[0])->up();
        }
        $files = glob(database_path('migrations/*_create_robot_identity_audit_logs_table.php')) ?: [];
        $this->assertCount(1, $files);
        (require $files[0])->up();
        Carbon::setTestNow(Carbon::parse('2026-12-01 12:00', 'Asia/Bangkok'));
    }
    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }
    private function fixtureUser(): User
    {
        return User::create(['name' => 'Fixture', 'username' => uniqid('fixture'), 'password' => 'fixture-hash']);
    }
    private function phoneRequest(?User $user): Request
    {
        $r = Request::create('/robot/phone', 'GET');
        $r->setLaravelSession(app('session')->driver());
        $r->setUserResolver(fn($guard = null) => $user);
        return $r;
    }
    public function test_public_portal_does_not_expose_identity(): void
    {
        $this->get('/robot/phone')->assertOk()->assertSee('เข้าสู่ระบบ Smart Care')->assertDontSee('เปิดบริการข้อมูลส่วนตัว 10 นาที');
    }
    public function test_guest_cannot_activate_or_read(): void
    {
        $this->postJson('/robot/phone/activate')->assertUnauthorized();
        $this->getJson('/robot/phone/attendance/student/1')->assertUnauthorized();
    }
    public function test_activation_and_audit(): void
    {
        $u = $this->fixtureUser();
        $r = $this->phoneRequest($u);
        $s = app(RobotPhoneSession::class);
        $this->assertFalse($s->active($r));
        $s->activate($r);
        $this->assertTrue($s->active($r));
        $this->assertDatabaseHas('robot_identity_audit_logs', ['user_id' => $u->id, 'event' => 'activate', 'http_status' => 200]);
    }
    public function test_expiry_at_ten_minutes(): void
    {
        $r = $this->phoneRequest($this->fixtureUser());
        $s = app(RobotPhoneSession::class);
        $s->activate($r);
        Carbon::setTestNow(now()->addMinutes(10));
        $this->assertFalse($s->active($r));
    }
    public function test_other_account_cannot_reuse_session(): void
    {
        $s = app(RobotPhoneSession::class);
        $s->activate($this->phoneRequest($this->fixtureUser()));
        $this->assertFalse($s->active($this->phoneRequest($this->fixtureUser())));
    }
    public function test_session_rotation_invalidates_grant(): void
    {
        $r = $this->phoneRequest($this->fixtureUser());
        $s = app(RobotPhoneSession::class);
        $s->activate($r);
        $r->session()->regenerate();
        $this->assertFalse($s->active($r));
    }
    public function test_password_change_invalidates_grant(): void
    {
        $u = $this->fixtureUser();
        $r = $this->phoneRequest($u);
        $s = app(RobotPhoneSession::class);
        $s->activate($r);
        $u->password = 'new-hash';
        $this->assertFalse($s->active($r));
    }
    public function test_revoke_removes_grant_and_audits(): void
    {
        $r = $this->phoneRequest($this->fixtureUser());
        $s = app(RobotPhoneSession::class);
        $s->activate($r);
        $s->revoke($r);
        $this->assertFalse($s->active($r));
        $this->assertDatabaseHas('robot_identity_audit_logs', ['event' => 'revoke', 'http_status' => 200]);
    }
    public function test_authenticated_without_phone_grant_is_denied(): void
    {
        $u = $this->fixtureUser();
        $this->actingAs($u, 'web')->getJson('/robot/phone/attendance/student/1')->assertForbidden();
        $this->assertDatabaseHas('robot_identity_audit_logs', ['user_id' => $u->id, 'event' => 'read_denied', 'http_status' => 403]);
    }
    public function test_activation_route_uses_current_account(): void
    {
        $u = $this->fixtureUser();
        $this->actingAs($u, 'web')->post('/robot/phone/activate', ['user_id' => 999])->assertRedirect(route('robot.phone.index'));
        $this->assertDatabaseHas('robot_identity_audit_logs', ['user_id' => $u->id, 'event' => 'activate']);
        $this->assertDatabaseMissing('robot_identity_audit_logs', ['user_id' => 999]);
    }
}
