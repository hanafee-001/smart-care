<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('teaching_supervision_evaluations', function (Blueprint $table) {
            $table->id();

            $table->foreignId('submission_id')
                ->constrained('teaching_supervision_submissions')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            /*
             * อ้างอิงสมาชิกในชุดโดยตรง เพราะคนเดียวกันอาจอยู่หลายชุด
             * และอาจมีตำแหน่งต่างกันในแต่ละชุด
             */
            $table->foreignId('team_member_id')
                ->constrained('teaching_supervision_team_members')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->string('evaluator_role_snapshot', 20);
            $table->string('evaluator_name_snapshot');

            $table->string('status', 30)->default('pending');
            $table->text('suggestion')->nullable();

            $table->timestamp('submitted_at')->nullable();

            $table->timestamp('cancelled_at')->nullable();
            $table->foreignId('cancelled_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->text('cancellation_reason')->nullable();

            $table->timestamp('reopened_at')->nullable();
            $table->foreignId('reopened_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->unique(
                ['submission_id', 'team_member_id'],
                'ts_evaluations_submission_member_unique'
            );

            $table->index(['submission_id', 'status'], 'ts_evaluations_submission_status_idx');
        });
    }

    public function down()
    {
        Schema::dropIfExists('teaching_supervision_evaluations');
    }
};
