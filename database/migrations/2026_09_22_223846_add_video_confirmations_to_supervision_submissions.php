<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('teaching_supervision_submissions', 'video_access_confirmed')) {
            Schema::table('teaching_supervision_submissions', function (Blueprint $table) {
                $table->boolean('video_access_confirmed')
                    ->default(false)
                    ->after('video_provider');
            });
        }

        if (! Schema::hasColumn('teaching_supervision_submissions', 'video_duration_confirmed')) {
            Schema::table('teaching_supervision_submissions', function (Blueprint $table) {
                $table->boolean('video_duration_confirmed')
                    ->default(false)
                    ->after('video_access_confirmed');
            });
        }
    }

    public function down(): void
    {
        $columns = [];

        if (Schema::hasColumn('teaching_supervision_submissions', 'video_duration_confirmed')) {
            $columns[] = 'video_duration_confirmed';
        }

        if (Schema::hasColumn('teaching_supervision_submissions', 'video_access_confirmed')) {
            $columns[] = 'video_access_confirmed';
        }

        if ($columns !== []) {
            Schema::table('teaching_supervision_submissions', function (Blueprint $table) use ($columns) {
                $table->dropColumn($columns);
            });
        }
    }
};
