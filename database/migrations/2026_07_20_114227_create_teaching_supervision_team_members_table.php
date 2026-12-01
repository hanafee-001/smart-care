<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('teaching_supervision_team_members', function (Blueprint $table) {
            $table->id();

            $table->foreignId('team_id')
                ->constrained('teaching_supervision_teams')
                ->cascadeOnUpdate()
                ->cascadeOnDelete();

            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->string('member_role', 20);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);

            $table->timestamp('appointed_at')->nullable();
            $table->timestamp('removed_at')->nullable();

            $table->foreignId('appointed_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->foreignId('removed_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->text('removal_reason')->nullable();

            $table->timestamps();

            $table->unique(['team_id', 'user_id'], 'ts_team_members_team_user_unique');
            $table->index(['user_id', 'is_active', 'member_role'], 'ts_team_members_user_idx');
        });
    }

    public function down()
    {
        Schema::dropIfExists('teaching_supervision_team_members');
    }
};
