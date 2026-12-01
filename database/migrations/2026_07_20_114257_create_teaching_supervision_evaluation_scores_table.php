<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('teaching_supervision_evaluation_scores', function (Blueprint $table) {
            $table->id();

            $table->foreignId('evaluation_id')
                ->constrained('teaching_supervision_evaluations')
                ->cascadeOnUpdate()
                ->cascadeOnDelete();

            $table->foreignId('form_item_id')
                ->constrained('teaching_supervision_form_items')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->unsignedTinyInteger('score')->nullable();
            $table->text('note')->nullable();

            $table->timestamps();

            $table->unique(
                ['evaluation_id', 'form_item_id'],
                'ts_evaluation_scores_unique'
            );
        });
    }

    public function down()
    {
        Schema::dropIfExists('teaching_supervision_evaluation_scores');
    }
};
