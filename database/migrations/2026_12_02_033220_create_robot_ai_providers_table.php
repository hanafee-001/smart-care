<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('robot_ai_providers', function (Blueprint $t) {
            $t->id();
            $t->string('name', 80);
            $t->string('provider', 20);
            $t->string('model', 160);
            $t->text('api_key_encrypted')->nullable();
            $t->boolean('enabled')->default(false);
            $t->boolean('native_tools')->default(false);
            $t->unsignedSmallInteger('priority')->default(100);
            $t->timestamps();
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('robot_ai_providers');
    }
};
