<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('teaching_supervision_submissions', function (Blueprint $table) {
            if (! Schema::hasColumn('teaching_supervision_submissions', 'teaching_methods')) {
                $table->text('teaching_methods')->nullable()->after('learning_outcomes');
            }

            if (! Schema::hasColumn('teaching_supervision_submissions', 'teaching_tools')) {
                $table->text('teaching_tools')->nullable()->after('teaching_methods');
            }
        });
    }

    public function down(): void
    {
        Schema::table('teaching_supervision_submissions', function (Blueprint $table) {
            $columns = [];
            if (Schema::hasColumn('teaching_supervision_submissions', 'teaching_tools')) {
                $columns[] = 'teaching_tools';
            }
            if (Schema::hasColumn('teaching_supervision_submissions', 'teaching_methods')) {
                $columns[] = 'teaching_methods';
            }
            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });
    }
};
