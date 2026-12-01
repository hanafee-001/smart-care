<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('access_audit_logs', function (Blueprint $table) {
            $table->id();
            // Preserve historical IDs after account deletion; no cascading deletion.
            $table->unsignedBigInteger('actor_id');
            $table->unsignedBigInteger('target_id');
            $table->string('permission', 150);
            $table->string('guard_name', 50);
            $table->boolean('direct_before');
            $table->boolean('direct_after');
            $table->timestamp('created_at');
            $table->index(['target_id', 'id']);
            $table->index(['actor_id', 'id']);
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('access_audit_logs');
    }
};
