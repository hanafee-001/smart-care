<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('robot_knowledge_items', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 100)->unique();
            $table->string('kind', 20)->default('faq'); // faq | announcement | news
            $table->string('title');
            $table->text('question')->nullable();
            $table->text('answer'); // plain text; do not publish arbitrary HTML
            $table->string('source_label')->nullable();
            $table->string('status', 20)->default('draft');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->foreignId('published_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            $table->index(['kind', 'status', 'published_at'], 'robot_knowledge_listing_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('robot_knowledge_items');
    }
};
