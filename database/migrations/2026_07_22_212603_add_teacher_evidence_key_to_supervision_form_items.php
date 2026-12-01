<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('teaching_supervision_form_items', 'teacher_evidence_key')) {
            Schema::table('teaching_supervision_form_items', function (Blueprint $table) {
                $table->string('teacher_evidence_key', 50)
                    ->nullable()
                    ->after('note_label');
            });
        }

        DB::table('teaching_supervision_form_items')
            ->whereIn('note_label', [
                'ระบุเทคนิคที่ใช้',
                'เทคนิคหรือวิธีการสอนที่ใช้',
            ])
            ->update([
                'teacher_evidence_key' => 'teaching_methods',
                'requires_note' => false,
            ]);

        DB::table('teaching_supervision_form_items')
            ->whereIn('note_label', [
                'ระบุเครื่องมือที่ใช้',
                'สื่อและเครื่องมือที่ใช้',
            ])
            ->update([
                'teacher_evidence_key' => 'teaching_tools',
                'requires_note' => false,
            ]);
    }

    public function down(): void
    {
        if (! Schema::hasColumn('teaching_supervision_form_items', 'teacher_evidence_key')) {
            return;
        }

        DB::table('teaching_supervision_form_items')
            ->whereIn('teacher_evidence_key', ['teaching_methods', 'teaching_tools'])
            ->update(['requires_note' => true]);

        Schema::table('teaching_supervision_form_items', function (Blueprint $table) {
            $table->dropColumn('teacher_evidence_key');
        });
    }
};
