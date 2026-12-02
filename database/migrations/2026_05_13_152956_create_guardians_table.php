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
        Schema::create('guardians', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->string('citizen_id', 13)->nullable()->unique();
            $table->foreignId('name_prefix_id')
                ->nullable()
                ->constrained('name_prefixes')
                ->nullOnDelete();
            $table->string('custom_prefix', 100)->nullable();
            $table->string('first_name', 100);
            $table->string('last_name', 100);

            $table->string('phone', 30)->nullable();
            $table->string('email')->nullable();
            $table->string('line_id', 100)->nullable();

            $table->string('occupation', 150)->nullable();
            $table->text('address')->nullable();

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
        Schema::dropIfExists('guardians');
    }
};
