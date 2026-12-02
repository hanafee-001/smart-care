<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('robot_identity_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id')->nullable()->index();
            $table->string('event', 32);
            $table->unsignedSmallInteger('http_status');
            $table->timestamp('created_at')->index();
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('robot_identity_audit_logs');
    }
};
