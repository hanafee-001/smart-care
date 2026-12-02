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
        Schema::create('robot_restricted_source_approvals', function (Blueprint $table) {
            $table->string('source_key', 64)->primary();
            $table->unsignedInteger('policy_revision');
            $table->unsignedInteger('contract_version');
            $table->unsignedBigInteger('approved_by');
            $table->timestamp('approved_at');
            $table->foreign('source_key')->references('source_key')->on('robot_data_source_policies');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('robot_restricted_source_approvals');
    }
};
