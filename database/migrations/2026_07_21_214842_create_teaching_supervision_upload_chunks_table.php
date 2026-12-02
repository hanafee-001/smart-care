<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('teaching_supervision_upload_chunks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('upload_session_id');
            $table->foreign('upload_session_id', 'ts_upload_chunks_session_fk')
                ->references('id')
                ->on('teaching_supervision_upload_sessions')
                ->cascadeOnUpdate()
                ->cascadeOnDelete();

            $table->unsignedInteger('chunk_index');
            $table->unsignedInteger('size');
            $table->string('checksum', 64);
            $table->string('path');
            $table->timestamp('uploaded_at');
            $table->timestamps();

            $table->unique(
                ['upload_session_id', 'chunk_index'],
                'ts_upload_chunks_session_index_uq'
            );
        });
    }

    public function down()
    {
        Schema::dropIfExists('teaching_supervision_upload_chunks');
    }
};
