<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('teaching_supervision_cycles', function (Blueprint $table) {
            $table->id();

            $table->foreignId('academic_term_id')
                ->constrained('academic_terms')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->string('name');
            $table->date('submission_start_date')->nullable();
            $table->date('submission_end_date')->nullable();
            $table->date('evaluation_start_date')->nullable();
            $table->date('evaluation_end_date')->nullable();

            $table->string('status', 30)->default('draft');
            $table->text('description')->nullable();

            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->foreignId('updated_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->index(['academic_term_id', 'status'], 'ts_cycles_term_status_idx');
        });
    }

    public function down()
    {
        Schema::dropIfExists('teaching_supervision_cycles');
    }
};
