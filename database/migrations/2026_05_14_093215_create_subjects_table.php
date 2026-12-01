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
        Schema::create('subjects', function (Blueprint $table) {
            $table->id();

            $table->foreignId('department_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->foreignId('education_level_id')
                ->nullable()
                ->constrained()
                ->nullOnDelete();

            $table->string('subject_code', 50)->unique();

            $table->string('name_th');
            $table->string('short_name_th', 100)->nullable();

            $table->string('name_en')->nullable();
            $table->string('short_name_en', 100)->nullable();

            $table->unsignedTinyInteger('theory_hours')->default(0);
            $table->unsignedTinyInteger('practice_hours')->default(0);
            $table->unsignedTinyInteger('credit')->default(0);

            /**
             * general   = วิชาสามัญ
             * vocational = วิชาชีพ
             * core      = วิชาชีพแกน
             * elective  = วิชาเลือก
             * activity  = กิจกรรม
             */
            $table->string('subject_type', 50)
                ->default('general');

            $table->boolean('is_general')
                ->default(false);

            /**
             * true = นักเรียนต่างแผนกลงได้
             */
            $table->boolean('allow_cross_department')
                ->default(true);

            /**
             * active
             * inactive
             * archived
             */
            $table->string('status', 50)
                ->default('active');

            $table->text('description')
                ->nullable();

            $table->timestamps();

            $table->index('department_id');
            $table->index('education_level_id');
            $table->index('subject_type');
            $table->index('status');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('subjects');
    }
};
