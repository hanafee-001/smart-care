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
        Schema::create('executives', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->nullable()
                ->constrained()
                ->nullOnDelete();

            $table->foreignId('executive_division_id')
                ->nullable()
                ->constrained('executive_divisions')
                ->nullOnDelete();

            $table->foreignId('executive_position_id')
                ->nullable()
                ->constrained('executive_positions')
                ->nullOnDelete();

            $table->string('citizen_id', 13)
                ->nullable()
                ->unique();

            $table->string('prefix', 30)->nullable();

            $table->string('first_name', 100);

            $table->string('last_name', 100);

            $table->string('phone', 30)->nullable();

            $table->string('email', 150)->nullable();

            $table->boolean('is_active')->default(true);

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
        Schema::dropIfExists('executives');
    }
};
