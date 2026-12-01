<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('teaching_supervision_teams', function (Blueprint $table) {
            $table->id();

            $table->foreignId('cycle_id')
                ->constrained('teaching_supervision_cycles')
                ->cascadeOnUpdate()
                ->cascadeOnDelete();

            $table->string('name');
            $table->text('description')->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);

            $table->timestamps();

            $table->unique(['cycle_id', 'name'], 'ts_teams_cycle_name_unique');
            $table->index(['cycle_id', 'is_active', 'sort_order'], 'ts_teams_cycle_idx');
        });
    }

    public function down()
    {
        Schema::dropIfExists('teaching_supervision_teams');
    }
};
