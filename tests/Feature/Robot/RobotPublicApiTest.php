<?php

namespace Tests\Feature\Robot;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/**
 * MUST be run with DB_CONNECTION=sqlite DB_DATABASE=:memory: (in an isolated test process).
 * No production, shared, or regular local database is ever migrated by this test.
 */
class RobotPublicApiTest extends TestCase
{
    private bool $fixtureReady = false;

    protected function setUp(): void
    {
        parent::setUp();

        if (config('database.default') !== 'sqlite'
            || config('database.connections.sqlite.database') !== ':memory:') {
            $this->markTestSkipped('Only isolated SQLite :memory: tests are permitted.');
        }

        Schema::create('users', function (Blueprint $table) {
            $table->id();
        });
        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('phone')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
        Schema::create('programs', function (Blueprint $table) {
            $table->id();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
        Schema::create('subjects', function (Blueprint $table) {
            $table->id();
            $table->string('status')->default('active');
            $table->timestamps();
        });

        (require database_path('migrations/2026_11_25_155553_create_robot_public_entries_table.php'))->up();
        (require database_path('migrations/2026_11_25_160632_create_robot_knowledge_items_table.php'))->up();
        DB::table('users')->insert(['id' => 1]);
        $this->fixtureReady = true;
    }

    protected function tearDown(): void
    {
        if ($this->fixtureReady) {
            Schema::dropIfExists('robot_knowledge_items');
            Schema::dropIfExists('robot_public_entries');
            Schema::dropIfExists('subjects');
            Schema::dropIfExists('programs');
            Schema::dropIfExists('departments');
            Schema::dropIfExists('users');
        }
        parent::tearDown();
    }

    private function seedDepartment(string $status = 'published', bool $active = true): void
    {
        $sourceTime = '2026-11-20 10:00:00';
        DB::table('departments')->insert([
            'id' => 1,
            'phone' => 'PRIVATE-DO-NOT-PUBLISH',
            'is_active' => $active,
            'created_at' => $sourceTime,
            'updated_at' => $sourceTime,
        ]);
        DB::table('robot_public_entries')->insert([
            'entity_type' => 'department',
            'source_id' => 1,
            'code' => 'DEMO-DPT',
            'title' => 'แผนกตัวอย่าง',
            'description' => 'คำอธิบายที่ตรวจทานแล้ว',
            'source_updated_at' => $sourceTime,
            'status' => $status,
            'reviewed_by' => $status === 'published' ? 1 : null,
            'reviewed_at' => $status === 'published' ? '2026-11-21 10:00:00' : null,
            'published_by' => $status === 'published' ? 1 : null,
            'published_at' => $status === 'published' ? '2026-11-22 10:00:00' : null,
            'created_at' => '2026-11-20 10:00:00',
            'updated_at' => '2026-11-22 10:00:00',
        ]);
    }

    public function test_public_response_contains_only_allowlisted_fields(): void
    {
        $this->seedDepartment();
        $response = $this->getJson('/api/robot/departments');
        $response->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'DEMO-DPT')
            ->assertJsonPath('data.0.visibility', 'public');

        $item = $response->json('data.0');
        $this->assertSame(['code', 'title', 'description', 'source', 'updated_at', 'visibility'], array_keys($item));
        $this->assertStringNotContainsString('PRIVATE-DO-NOT-PUBLISH', $response->getContent());
    }

    public function test_draft_records_are_not_public(): void
    {
        $this->seedDepartment('draft');
        $this->getJson('/api/robot/departments')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_inactive_source_is_not_public(): void
    {
        $this->seedDepartment('published', false);
        $this->getJson('/api/robot/departments')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_changed_source_requires_a_new_approval(): void
    {
        $this->seedDepartment();
        DB::table('departments')->where('id', 1)->update(['updated_at' => '2026-11-23 10:00:00']);
        $this->getJson('/api/robot/departments')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_invalid_pagination_is_rejected(): void
    {
        $this->getJson('/api/robot/departments?per_page=300')->assertStatus(422);
    }

    public function test_teacher_endpoint_is_not_exposed(): void
    {
        $this->getJson('/api/robot/teachers')->assertStatus(404);
    }

    public function test_knowledge_requires_review_and_publication(): void
    {
        DB::table('robot_knowledge_items')->insert([
            'slug' => 'demo-faq', 'kind' => 'faq',
            'title' => 'คำถามตัวอย่าง', 'question' => 'สอบถามได้อย่างไร',
            'answer' => 'ติดต่อช่องทางประชาสัมพันธ์ที่ประกาศไว้',
            'status' => 'published',
            'reviewed_by' => null, 'reviewed_at' => null,
            'published_by' => 1, 'published_at' => '2026-11-22 10:00:00',
            'created_at' => '2026-11-20 10:00:00',
            'updated_at' => '2026-11-22 10:00:00',
        ]);
        $this->getJson('/api/robot/knowledge')->assertOk()->assertJsonCount(0, 'data');

        DB::table('robot_knowledge_items')->where('slug', 'demo-faq')->update([
            'reviewed_by' => 1, 'reviewed_at' => '2026-11-21 10:00:00',
        ]);
        $this->getJson('/api/robot/knowledge?kind=faq')
            ->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'demo-faq');
    }
}
