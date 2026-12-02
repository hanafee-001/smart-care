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
        Schema::create('morning_assembly_group_settings', function (Blueprint $table) {
            $table->id();

            $table->foreignId('academic_term_id')
                ->constrained('academic_terms')
                ->cascadeOnDelete();

            $table->foreignId('student_group_id')
                ->constrained('student_groups')
                ->cascadeOnDelete();

            /**
             * true  = กลุ่มนี้ต้องเข้าแถวหน้าเสาธงในภาคเรียนนี้
             * false = กลุ่มนี้ไม่ต้องเข้าแถว เช่น ออกฝึกงาน
             */
            $table->boolean('is_required')->default(true);

            $table->string('exempt_type', 50)->nullable();
            // professional_training, long_activity, other

            $table->text('note')->nullable();

            $table->foreignId('managed_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->unique(
                ['academic_term_id', 'student_group_id'],
                'morning_assembly_group_setting_unique'
            );

            $table->index(['academic_term_id', 'is_required'], 'ma_group_setting_term_required_index');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('morning_assembly_group_settings');
    }
};
