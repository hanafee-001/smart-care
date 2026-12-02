<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('robot_public_entries', function (Blueprint $table) {
            $table->id();
            // Only department/program/subject are supported by the v1 service.
            $table->string('entity_type', 30);
            $table->unsignedBigInteger('source_id');

            // Approved *snapshots*, not unfiltered live Eloquent records.
            $table->string('code', 100);
            $table->string('title');
            $table->text('description')->nullable();
            $table->dateTime('source_updated_at')->nullable();

            $table->string('status', 20)->default('draft');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->foreignId('published_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            $table->unique(['entity_type', 'source_id'], 'robot_public_source_unique');
            $table->index(['entity_type', 'status', 'published_at'], 'robot_public_listing_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('robot_public_entries');
    }
};
