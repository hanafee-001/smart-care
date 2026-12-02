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
        Schema::create('morning_assembly_sessions', function (Blueprint $table) {
            $table->id();

            $table->foreignId('academic_term_id')
                ->constrained('academic_terms')
                ->cascadeOnDelete();

            $table->foreignId('student_group_id')
                ->constrained('student_groups')
                ->cascadeOnDelete();

            $table->date('session_date');

            /**
             * สัปดาห์ที่ในภาคเรียน
             * ปวช. อาจใช้ 1-17
             * ปวส. อาจใช้ 1-15
             */
            $table->unsignedTinyInteger('week_no')->nullable();

            /**
             * draft     = บันทึกร่าง / ยังแก้ไขได้
             * submitted = ส่งผลแล้ว
             * locked    = ล็อกแล้ว
             * cancelled = งดเช็คเฉพาะกลุ่มนี้
             */
            $table->string('status', 30)->default('draft');

            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('locked_at')->nullable();

            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->foreignId('updated_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->text('remark')->nullable();

            $table->timestamps();

            $table->unique(
                ['academic_term_id', 'student_group_id', 'session_date'],
                'morning_assembly_session_unique'
            );

            $table->index(['academic_term_id', 'session_date'], 'ma_session_term_date_index');
            $table->index(['student_group_id', 'session_date'], 'ma_session_group_date_index');
            $table->index(['status', 'session_date'], 'ma_session_status_date_index');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('morning_assembly_sessions');
    }
};
