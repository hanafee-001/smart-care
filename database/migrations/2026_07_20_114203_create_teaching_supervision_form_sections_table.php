<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('teaching_supervision_form_sections', function (Blueprint $table) {
            $table->id();

            $table->foreignId('cycle_id')
                ->constrained('teaching_supervision_cycles')
                ->cascadeOnUpdate()
                ->cascadeOnDelete();

            $table->string('title');
            $table->text('description')->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);

            $table->timestamps();

            $table->index(['cycle_id', 'is_active', 'sort_order'], 'ts_form_sections_cycle_idx');
        });
    }

    public function down()
    {
        Schema::dropIfExists('teaching_supervision_form_sections');
    }
};
