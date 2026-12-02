<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('teaching_supervision_upload_sessions', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique('ts_upload_sessions_uuid_uq');

            $table->foreignId('submission_id');
            $table->foreign('submission_id', 'ts_upload_sessions_submission_fk')
                ->references('id')
                ->on('teaching_supervision_submissions')
                ->cascadeOnUpdate()
                ->cascadeOnDelete();

            $table->foreignId('user_id');
            $table->foreign('user_id', 'ts_upload_sessions_user_fk')
                ->references('id')
                ->on('users')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->string('upload_type', 30);
            $table->string('disk', 50)->default('local');
            $table->string('temporary_directory');
            $table->string('original_name');
            $table->string('declared_mime_type', 150)->nullable();
            $table->string('detected_mime_type', 150)->nullable();

            $table->unsignedBigInteger('total_size');
            $table->unsignedInteger('chunk_size');
            $table->unsignedInteger('total_chunks');
            $table->unsignedInteger('uploaded_chunks')->default(0);

            $table->string('status', 30)->default('initialized');
            $table->string('expected_checksum', 64)->nullable();
            $table->string('actual_checksum', 64)->nullable();
            $table->string('final_path')->nullable();
            $table->text('error_message')->nullable();

            $table->timestamp('expires_at');
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();

            $table->index(
                ['submission_id', 'upload_type', 'status'],
                'ts_upload_sessions_submission_type_status_idx'
            );
            $table->index(
                ['status', 'expires_at'],
                'ts_upload_sessions_status_expires_idx'
            );
        });
    }

    public function down()
    {
        Schema::dropIfExists('teaching_supervision_upload_sessions');
    }
};
