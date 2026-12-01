<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('teaching_supervision_submissions', function (Blueprint $table) {
            $table->id();

            $table->foreignId('assignment_id')
                ->constrained('teaching_supervision_assignments')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            /*
             * class_schedules ผูกกลุ่มเรียนแบบ many-to-many
             * จึงอ้างอิงแถวจริงใน class_schedule_student_groups
             * เพื่อระบุ "รายวิชา + กลุ่มเรียน" ที่ครูเลือกอย่างชัดเจน
             */
            $table->foreignId('class_schedule_student_group_id')
                ->nullable();

            $table->foreign(
                'class_schedule_student_group_id',
                'ts_submissions_schedule_group_fk'
            )
                ->references('id')
                ->on('class_schedule_student_groups')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->string('lesson_unit_no', 50)->nullable();
            $table->string('lesson_unit_title')->nullable();
            $table->text('learning_outcomes')->nullable();
            $table->text('additional_note')->nullable();

            /*
             * Lesson plan PDF
             */
            $table->string('lesson_plan_disk')->nullable();
            $table->string('lesson_plan_path')->nullable();
            $table->string('lesson_plan_original_name')->nullable();
            $table->string('lesson_plan_mime_type', 150)->nullable();
            $table->unsignedBigInteger('lesson_plan_size')->nullable();
            $table->timestamp('lesson_plan_uploaded_at')->nullable();

            /*
             * Teaching video
             */
            $table->string('video_source_type', 30)->default('upload');
            $table->string('video_disk')->nullable();
            $table->string('video_path')->nullable();
            $table->string('video_original_name')->nullable();
            $table->string('video_mime_type', 150)->nullable();
            $table->unsignedBigInteger('video_size')->nullable();
            $table->unsignedInteger('video_duration_seconds')->nullable();
            $table->string('video_checksum', 64)->nullable();
            $table->timestamp('video_uploaded_at')->nullable();

            /*
             * เตรียมรองรับ external link ในอนาคต
             */
            $table->text('video_url')->nullable();
            $table->string('video_provider', 50)->nullable();

            $table->string('status', 30)->default('draft');
            $table->timestamp('submitted_at')->nullable();

            $table->timestamp('returned_at')->nullable();
            $table->foreignId('returned_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->text('returned_reason')->nullable();

            $table->foreignId('approved_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamp('approved_at')->nullable();

            $table->foreignId('released_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamp('released_at')->nullable();

            $table->timestamps();

            $table->unique('assignment_id', 'ts_submissions_assignment_unique');
            $table->index('status', 'ts_submissions_status_idx');
        });
    }

    public function down()
    {
        Schema::dropIfExists('teaching_supervision_submissions');
    }
};
