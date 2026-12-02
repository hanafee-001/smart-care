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
        Schema::table('students', function (Blueprint $table) {
            $table->foreignId('user_id')
                ->nullable()
                ->after('id')
                ->constrained('users')
                ->nullOnDelete();

            $table->string('citizen_id', 13)
                ->nullable()
                ->unique()
                ->after('student_code');

            $table->enum('gender', ['male', 'female', 'other'])
                ->nullable()
                ->after('last_name');

            $table->date('birth_date')
                ->nullable()
                ->after('gender');

            $table->text('address')
                ->nullable()
                ->after('email');

            $table->string('photo')
                ->nullable()
                ->after('address');

            $table->index('citizen_id');
            $table->index('gender');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('students', function (Blueprint $table) {
            $table->dropForeign(['user_id']);

            $table->dropIndex(['citizen_id']);
            $table->dropIndex(['gender']);

            $table->dropColumn([
                'user_id',
                'citizen_id',
                'gender',
                'birth_date',
                'address',
                'photo',
            ]);
        });
    }
};
