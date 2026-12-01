<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('teaching_supervision_form_items', function (Blueprint $table) {
            $table->id();

            $table->foreignId('section_id')
                ->constrained('teaching_supervision_form_sections')
                ->cascadeOnUpdate()
                ->cascadeOnDelete();

            $table->string('item_no', 30)->nullable();
            $table->text('description');

            $table->boolean('requires_note')->default(false);
            $table->string('note_label')->nullable();

            $table->decimal('weight', 8, 2)->default(1.00);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);

            $table->timestamps();

            $table->index(['section_id', 'is_active', 'sort_order'], 'ts_form_items_section_idx');
        });
    }

    public function down()
    {
        Schema::dropIfExists('teaching_supervision_form_items');
    }
};
