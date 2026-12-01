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
        Schema::create('student_groups', function (Blueprint $table) {
            $table->id();
            $table->string('group_code', 20)->nullable()->unique();

            $table->foreignId('department_id')
                ->constrained('departments')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->foreignId('education_level_id')
                ->constrained('education_levels')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->foreignId('program_id')
                ->constrained('programs')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->foreignId('entry_academic_year_id')
                ->constrained('academic_years')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            // ยกเลิกไม่ใช้แล้ว ให้ model สร้าง append ให้
            // $table->string('name_th');
            // $table->string('short_name_th', 50)->nullable();

            // $table->string('name_en')->nullable();
            // $table->string('short_name_en', 50)->nullable();

            $table->unsignedTinyInteger('room');

            $table->boolean('is_active')->default(true);

            $table->text('description')->nullable();

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('student_groups');
    }
};
