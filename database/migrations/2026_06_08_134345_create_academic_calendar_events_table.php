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
        Schema::create('academic_calendar_events', function (Blueprint $table) {
            $table->id();

            $table->foreignId('academic_term_id')
                ->constrained('academic_terms')
                ->cascadeOnDelete();

            $table->date('event_date');

            $table->string('event_type', 50)->default('holiday');
            // holiday, makeup_day, exam, activity, assembly_cancel, class_cancel, other

            $table->string('title');
            $table->text('description')->nullable();

            /**
             * false = ไม่ใช่วันเรียน เช่น วันหยุดราชการ
             * true  = เป็นวันเรียน เช่น วันเรียนชดเชย
             */
            $table->boolean('is_school_day')->default(false);

            /**
             * ใช้ระบุว่า event นี้มีผลกับระบบเช็คชื่อเข้าเรียนหรือไม่
             */
            $table->boolean('affects_class_attendance')->default(true);

            /**
             * ใช้ระบุว่า event นี้มีผลกับระบบเช็คชื่อหน้าเสาธงหรือไม่
             */
            $table->boolean('affects_morning_assembly')->default(true);

            $table->boolean('is_active')->default(true);

            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->unique(
                ['academic_term_id', 'event_date', 'event_type'],
                'academic_calendar_event_unique'
            );

            $table->index(['academic_term_id', 'event_date'], 'academic_calendar_term_date_index');
            $table->index(['event_type', 'is_active'], 'academic_calendar_type_active_index');
            $table->index(['affects_class_attendance', 'affects_morning_assembly'], 'academic_calendar_affects_index');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('academic_calendar_events');
    }
};
