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
        Schema::create('notification_event_logs', function (Blueprint $table) {
            $table->id();

            $table->foreignId('notification_message_id')
                ->nullable()
                ->constrained('notification_messages')
                ->nullOnDelete();

            $table->foreignId('parent_message_id')
                ->nullable()
                ->constrained('notification_messages')
                ->nullOnDelete();

            $table->string('notification_type_code', 100);
            $table->string('rule_code', 100)->nullable();

            // event_key = เหตุการณ์หลัก เช่น attendance.not_submitted:2026-06-05:schedule-15:group-3
            // send_key  = รอบการส่งของเหตุการณ์นั้น เช่น scheduled หรือ manual:20260605173500:user-8
            $table->string('event_key', 255);
            $table->string('send_key', 255);

            $table->string('trigger_source', 30)->default('system');
            $table->string('dedupe_strategy', 30)->default('once');

            $table->date('event_date')->nullable();

            $table->string('source_type', 100)->nullable();
            $table->unsignedBigInteger('source_id')->nullable();

            $table->foreignId('academic_term_id')
                ->nullable()
                ->constrained('academic_terms')
                ->nullOnDelete();

            $table->foreignId('class_schedule_id')
                ->nullable()
                ->constrained('class_schedules')
                ->nullOnDelete();

            $table->foreignId('student_group_id')
                ->nullable()
                ->constrained('student_groups')
                ->nullOnDelete();

            $table->foreignId('student_id')
                ->nullable()
                ->constrained('students')
                ->nullOnDelete();

            $table->foreignId('teacher_id')
                ->nullable()
                ->constrained('teachers')
                ->nullOnDelete();

            $table->foreignId('subject_id')
                ->nullable()
                ->constrained('subjects')
                ->nullOnDelete();

            $table->timestamp('sent_at')->nullable();
            $table->json('payload')->nullable();

            $table->timestamps();

            $table->unique(['event_key', 'send_key'], 'notification_event_unique');

            $table->index(['notification_type_code', 'event_date']);
            $table->index(['rule_code', 'event_date']);
            $table->index(['trigger_source', 'event_date']);
            $table->index(['source_type', 'source_id']);
            $table->index(['teacher_id', 'event_date']);
            $table->index(['student_id', 'event_date']);
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('notification_event_logs');
    }
};
