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
        Schema::create('name_prefixes', function (Blueprint $table) {
            $table->id();

            $table->string('name_th', 100);
            $table->string('short_name_th', 50)->nullable();

            $table->string('name_en', 100)->nullable();
            $table->string('short_name_en', 50)->nullable();

            $table->enum('gender', [
                'male',
                'female',
                'other',
                'all',
            ])->default('all');

            $table->integer('sort_order')->default(0);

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
        Schema::dropIfExists('name_prefixes');
    }
};
