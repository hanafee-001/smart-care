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
        Schema::create('notification_messages', function (Blueprint $table) {
            $table->id();

            $table->foreignId('notification_type_id')
                ->nullable()
                ->constrained('notification_types')
                ->nullOnDelete();

            $table->foreignId('parent_message_id')
                ->nullable()
                ->constrained('notification_messages')
                ->nullOnDelete();

            $table->string('trigger_source', 30)->default('system');
            $table->string('title');
            $table->text('body')->nullable();
            $table->string('link_url')->nullable();
            $table->string('priority', 20)->default('normal');

            $table->foreignId('sender_user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->string('target_type')->nullable();
            $table->json('target_payload')->nullable();
            $table->json('channels')->nullable();

            $table->timestamp('scheduled_at')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->string('status', 30)->default('sent');

            $table->timestamps();

            $table->index(['trigger_source', 'status']);
            $table->index('sent_at');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('notification_messages');
    }
};
