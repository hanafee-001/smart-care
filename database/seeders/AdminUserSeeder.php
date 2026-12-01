<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        $user = User::updateOrCreate(

            ['email' => 'rapattorn.yvc@gmail.com'],
            [
                'name' => 'System Developer',
                'password' => Hash::make('kate#8899')
            ]
        );

        $user->assignRole('programmer');
    }
}
