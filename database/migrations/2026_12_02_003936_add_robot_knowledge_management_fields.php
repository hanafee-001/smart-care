<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('robot_knowledge_items', function (Blueprint $t) {
            $t->string('category', 100)->nullable();
            $t->string('tags', 255)->nullable();
            $t->string('visibility', 20)->default('public');
            $t->unsignedInteger('revision')->default(1);
            $t->string('media_path')->nullable();
            $t->string('media_name')->nullable();
        });
    }
    public function down(): void
    {
        Schema::table('robot_knowledge_items', fn(Blueprint $t) => $t->dropColumn(['category', 'tags', 'visibility', 'revision', 'media_path', 'media_name']));
    }
};
