<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('teaching_supervision_submissions', 'class_schedule_id')) {
            Schema::table('teaching_supervision_submissions', function (Blueprint $table) {
                $table->unsignedBigInteger('class_schedule_id')
                    ->nullable()
                    ->after('assignment_id');

                $table->foreign(
                    'class_schedule_id',
                    'ts_submission_schedule_fk'
                )
                    ->references('id')
                    ->on('class_schedules')
                    ->nullOnDelete();
            });
        }

        if (Schema::hasColumn(
            'teaching_supervision_submissions',
            'class_schedule_student_group_id'
        )) {
            DB::table('teaching_supervision_submissions')
                ->whereNull('class_schedule_id')
                ->whereNotNull('class_schedule_student_group_id')
                ->orderBy('id')
                ->chunkById(100, function ($submissions) {
                    foreach ($submissions as $submission) {
                        $classScheduleId = DB::table('class_schedule_student_groups')
                            ->where('id', $submission->class_schedule_student_group_id)
                            ->value('class_schedule_id');

                        if ($classScheduleId) {
                            DB::table('teaching_supervision_submissions')
                                ->where('id', $submission->id)
                                ->update([
                                    'class_schedule_id' => $classScheduleId,
                                ]);
                        }
                    }
                });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('teaching_supervision_submissions', 'class_schedule_id')) {
            Schema::table('teaching_supervision_submissions', function (Blueprint $table) {
                $table->dropForeign('ts_submission_schedule_fk');
                $table->dropColumn('class_schedule_id');
            });
        }
    }
};
