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
        Schema::table('roles', function (Blueprint $table) {
            $table->string('display_name_th', 100)
                ->nullable()
                ->after('name');

            $table->string('display_name_en', 100)
                ->nullable()
                ->after('display_name_th');

            $table->string('description', 255)
                ->nullable()
                ->after('display_name_en');

            $table->integer('sort_order')
                ->default(0)
                ->after('description');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('roles', function (Blueprint $table) {
            $table->dropColumn([
                'display_name_th',
                'display_name_en',
                'description',
                'sort_order',
            ]);
        });
    }
};
