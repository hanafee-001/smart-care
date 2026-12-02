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
        Schema::create('morning_assembly_student_exemptions', function (Blueprint $table) {
            $table->id();

            $table->foreignId('academic_term_id')
                ->constrained('academic_terms')
                ->cascadeOnDelete();

            $table->foreignId('student_group_id')
                ->constrained('student_groups')
                ->cascadeOnDelete();

            $table->foreignId('student_id')
                ->constrained('students')
                ->cascadeOnDelete();

            /**
             * late_card          = บัตรสาย / ได้รับอนุญาตให้มาสาย
             * medical            = เหตุผลทางสุขภาพ
             * internship         = ฝึกงาน
             * special_permission = ได้รับอนุญาตกรณีพิเศษ
             * other              = อื่น ๆ
             */
            $table->string('exempt_type', 50)->default('other');

            $table->text('reason')->nullable();

            /**
             * ถ้า null = ใช้ทั้งภาคเรียน หรือไม่จำกัดช่วงวันที่
             */
            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();

            $table->boolean('is_active')->default(true);

            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->index(
                ['academic_term_id', 'student_group_id'],
                'ma_exempt_term_group_index'
            );

            $table->index(
                ['student_id', 'is_active'],
                'ma_exempt_student_active_index'
            );

            $table->index(
                ['start_date', 'end_date'],
                'ma_exempt_date_range_index'
            );
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('morning_assembly_student_exemptions');
    }
};
