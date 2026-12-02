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
        Schema::create('morning_assembly_records', function (Blueprint $table) {
            $table->id();

            $table->foreignId('morning_assembly_session_id')
                ->constrained('morning_assembly_sessions')
                ->cascadeOnDelete();

            $table->foreignId('student_id')
                ->constrained('students')
                ->cascadeOnDelete();

            /**
             * present        = มา
             * late           = สาย
             * personal_leave = ลากิจ
             * sick_leave     = ลาป่วย
             * absent         = ขาด
             * exempted       = ยกเว้น
             */
            $table->string('status', 30)->nullable();

            $table->timestamp('checked_at')->nullable();

            $table->text('remark')->nullable();

            $table->timestamps();

            $table->unique(
                ['morning_assembly_session_id', 'student_id'],
                'morning_assembly_record_unique'
            );

            $table->index(['student_id', 'status'], 'ma_record_student_status_index');
            $table->index(['status', 'checked_at'], 'ma_record_status_checked_index');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('morning_assembly_records');
    }
};
