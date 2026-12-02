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
        Schema::create('notification_rules', function (Blueprint $table) {
            $table->id();

            $table->foreignId('notification_type_id')
                ->constrained('notification_types')
                ->cascadeOnDelete();

            $table->string('recipient_role')->nullable();
            $table->string('channel', 30)->default('database');
            $table->string('timing_type', 30)->default('immediate');
            $table->unsignedInteger('delay_minutes')->default(0);
            $table->time('quiet_hours_start')->nullable();
            $table->time('quiet_hours_end')->nullable();
            $table->boolean('is_enabled')->default(true);

            $table->timestamps();

            $table->index(['recipient_role', 'channel', 'timing_type']);
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('notification_rules');
    }
};
