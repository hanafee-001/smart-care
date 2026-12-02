<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('teaching_supervision_form_items', 'teacher_evidence_key')) {
            return;
        }

        DB::table('teaching_supervision_form_items')
            ->whereIn('note_label', [
                'ระบุเทคนิคที่ใช้',
                'ระบุเทคนิคหรือวิธีการสอนที่ใช้',
                'เทคนิคหรือวิธีการสอนที่ใช้',
            ])
            ->update([
                'teacher_evidence_key' => 'teaching_methods',
                'requires_note' => false,
                'updated_at' => now(),
            ]);

        DB::table('teaching_supervision_form_items')
            ->whereIn('note_label', [
                'ระบุเครื่องมือที่ใช้',
                'ระบุสื่อและเครื่องมือที่ใช้',
                'สื่อและเครื่องมือที่ใช้',
            ])
            ->update([
                'teacher_evidence_key' => 'teaching_tools',
                'requires_note' => false,
                'updated_at' => now(),
            ]);
    }

    public function down(): void
    {
        if (! Schema::hasColumn('teaching_supervision_form_items', 'teacher_evidence_key')) {
            return;
        }

        DB::table('teaching_supervision_form_items')
            ->where('teacher_evidence_key', 'teaching_methods')
            ->whereIn('note_label', [
                'ระบุเทคนิคที่ใช้',
                'ระบุเทคนิคหรือวิธีการสอนที่ใช้',
                'เทคนิคหรือวิธีการสอนที่ใช้',
            ])
            ->update([
                'teacher_evidence_key' => null,
                'requires_note' => true,
                'updated_at' => now(),
            ]);

        DB::table('teaching_supervision_form_items')
            ->where('teacher_evidence_key', 'teaching_tools')
            ->whereIn('note_label', [
                'ระบุเครื่องมือที่ใช้',
                'ระบุสื่อและเครื่องมือที่ใช้',
                'สื่อและเครื่องมือที่ใช้',
            ])
            ->update([
                'teacher_evidence_key' => null,
                'requires_note' => true,
                'updated_at' => now(),
            ]);
    }
};
