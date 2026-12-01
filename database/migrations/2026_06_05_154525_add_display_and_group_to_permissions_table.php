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
        Schema::table('permissions', function (Blueprint $table) {
            if (!Schema::hasColumn('permissions', 'display_name_th')) {
                $table->string('display_name_th')->nullable()->after('guard_name');
            }

            if (!Schema::hasColumn('permissions', 'display_name_en')) {
                $table->string('display_name_en')->nullable()->after('display_name_th');
            }

            if (!Schema::hasColumn('permissions', 'group')) {
                $table->string('group')->nullable()->after('display_name_en');
            }

            if (!Schema::hasColumn('permissions', 'sort_order')) {
                $table->unsignedInteger('sort_order')->default(0)->after('group');
            }
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('permissions', function (Blueprint $table) {
            if (Schema::hasColumn('permissions', 'sort_order')) {
                $table->dropColumn('sort_order');
            }

            if (Schema::hasColumn('permissions', 'group')) {
                $table->dropColumn('group');
            }

            if (Schema::hasColumn('permissions', 'display_name_en')) {
                $table->dropColumn('display_name_en');
            }

            if (Schema::hasColumn('permissions', 'display_name_th')) {
                $table->dropColumn('display_name_th');
            }
        });
    }
};
