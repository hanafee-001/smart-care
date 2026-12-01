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
        Schema::create('students', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_group_id')
                ->constrained('student_groups')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->string('student_code', 50)->unique();

            $table->string('prefix', 20)->nullable();
            $table->string('first_name', 100);
            $table->string('last_name', 100);

            $table->string('phone', 20)->nullable();
            $table->string('email')->nullable();

            $table->string('status')->default('studying');
            // studying, graduated, resigned, inactive

            $table->boolean('is_active')->default(true);
            $table->text('description')->nullable();

            $table->timestamps();

            $table->index('student_group_id');
            $table->index('status');
            $table->index('is_active');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('students');
    }
};
