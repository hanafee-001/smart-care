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
        Schema::create('attendance_records', function (Blueprint $table) {
            $table->id();

            $table->foreignId('attendance_session_id')
                ->constrained('attendance_sessions')
                ->cascadeOnDelete();

            $table->foreignId('student_id')->constrained()->cascadeOnDelete();

            $table->enum('attendance_status', [
                'present',
                'late',
                'personal_leave',
                'sick_leave',
                'absent',
            ])->default('present');

            $table->time('checkin_time')->nullable();
            $table->text('remark')->nullable();

            $table->timestamps();

            $table->unique([
                'attendance_session_id',
                'student_id',
            ], 'attendance_record_unique');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('attendance_records');
    }
};
