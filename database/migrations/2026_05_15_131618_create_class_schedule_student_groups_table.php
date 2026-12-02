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
        Schema::create('class_schedule_student_groups', function (Blueprint $table) {
            $table->id();

            $table->foreignId('class_schedule_id')
                ->constrained('class_schedules')
                ->cascadeOnDelete();

            $table->foreignId('student_group_id')
                ->constrained('student_groups')
                ->cascadeOnDelete();

            $table->timestamps();

            $table->unique(
                ['class_schedule_id', 'student_group_id'],
                'class_schedule_group_unique'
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
        Schema::dropIfExists('class_schedule_student_groups');
    }
};
