<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('teaching_supervision_assignments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('cycle_id')
                ->constrained('teaching_supervision_cycles')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->foreignId('teacher_id')
                ->constrained('teachers')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->foreignId('team_id')
                ->constrained('teaching_supervision_teams')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->string('status', 30)->default('assigned');

            $table->foreignId('assigned_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('assigned_at')->nullable();

            $table->timestamps();

            $table->unique(['cycle_id', 'teacher_id'], 'ts_assignments_cycle_teacher_unique');
            $table->index(['team_id', 'status'], 'ts_assignments_team_status_idx');
        });
    }

    public function down()
    {
        Schema::dropIfExists('teaching_supervision_assignments');
    }
};
