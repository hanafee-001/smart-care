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
        Schema::table('programs', function (Blueprint $table) {
            // เพิ่ม education level relation
            $table->foreignId('education_level_id')
                ->nullable()
                ->after('department_id')
                ->constrained('education_levels')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            // เพิ่มชื่อย่อ
            $table->string('short_name_th', 50)
                ->nullable()
                ->after('name_th');

            $table->string('short_name_en', 50)
                ->nullable()
                ->after('name_en');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('programs', function (Blueprint $table) {
            $table->dropForeign([
                'education_level_id'
            ]);

            $table->dropColumn([
                'education_level_id',
                'short_name_th',
                'short_name_en',
            ]);
        });
    }
};
