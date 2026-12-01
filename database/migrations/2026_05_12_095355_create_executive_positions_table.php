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
        Schema::create('executive_positions', function (Blueprint $table) {
            $table->id();

            $table->string('code', 50)->unique();

            $table->string('name_th', 150);
            $table->string('name_en', 150)->nullable();

            /*
            director
            deputy_director
            assistant_director
            head
            */

            $table->string('level', 50)->nullable();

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
        Schema::dropIfExists('executive_positions');
    }
};
