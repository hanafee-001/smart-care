<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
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
        Schema::table('teachers', function (Blueprint $table) {
            $table->string('position_legacy')->nullable()->after('position');

            $table->foreignId('teacher_position_id')
                ->nullable()
                ->after('position_legacy')
                ->constrained('teacher_positions')
                ->restrictOnDelete();

            $table->foreignId('teacher_rank_id')
                ->nullable()
                ->after('teacher_position_id')
                ->constrained('teacher_ranks')
                ->restrictOnDelete();
        });

        DB::table('teachers')
            ->whereNull('position_legacy')
            ->update(['position_legacy' => DB::raw('position')]);
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('teachers', function (Blueprint $table) {
            $table->dropForeign(['teacher_position_id']);
            $table->dropForeign(['teacher_rank_id']);
            $table->dropColumn([
                'teacher_position_id',
                'teacher_rank_id',
                'position_legacy',
            ]);
        });
    }
};
