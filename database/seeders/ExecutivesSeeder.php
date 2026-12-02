<?php

namespace Database\Seeders;

use App\Models\Executive;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\PermissionRegistrar;

class ExecutivesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $items = [
            [
                'citizen_id' => '3950500036264',
                'prefix' => 'นาง',
                'first_name' => 'ประกายแก้ว',
                'last_name' => 'ศุภอักษร',
                'full_name' => 'นางประกายแก้ว ศุภอักษร',
                'position' => 'ผู้อำนวยการวิทยาลัยอาชีวศึกษายะลา',
                'source_dept_id' => 'DRT001',
                'email' => null,
                'phone' => '0994299398',
                'is_active' => true,
                'telegram_chat_id' => '8334953868',
                'password' => '0994299398',
                'role' => 'executive',
                'executive_position_id' => 1,
                'executive_division_id' => null,
            ],
            [
                'citizen_id' => '3960100178967',
                'prefix' => 'นาย',
                'first_name' => 'เอกองค์',
                'last_name' => 'หลงราม',
                'full_name' => 'นายเอกองค์ หลงราม',
                'position' => 'รองผู้อำนวยการวิทยาลัยอาชีวศึกษายะลา',
                'source_dept_id' => 'PCD002',
                'email' => 'ekong2002@gmail.com',
                'phone' => '0812725134',
                'is_active' => true,
                'telegram_chat_id' => '8292451304',
                'password' => '0812725134',
                'role' => 'executive',
                'executive_position_id' => 2,
                'executive_division_id' => 2,
            ],
            [
                'citizen_id' => '3950100423031',
                'prefix' => 'นาย',
                'first_name' => 'วสุชากร',
                'last_name' => 'แก้วไฝ',
                'full_name' => 'นายวสุชากร แก้วไฝ',
                'position' => 'รองผู้อำนวยการวิทยาลัยอาชีวศึกษายะลา',
                'source_dept_id' => 'ACD003',
                'email' => null,
                'phone' => '0945789287',
                'is_active' => true,
                'telegram_chat_id' => '7981919814',
                'password' => '0945789287',
                'role' => 'executive',
                'executive_position_id' => 2,
                'executive_division_id' => 4,
            ],
            [
                'citizen_id' => '1949900065336',
                'prefix' => 'นาย',
                'first_name' => 'พงศธร',
                'last_name' => 'วรรธนะปิติ',
                'full_name' => 'นายพงศธร วรรธนะปิติ',
                'position' => 'รองผู้อำนวยการ',
                'source_dept_id' => 'HR001',
                'email' => 'bamrungban@gmail.com',
                'phone' => '0950179888',
                'is_active' => true,
                'telegram_chat_id' => '8317403593',
                'password' => '0950179888',
                'role' => 'executive',
                'executive_position_id' => 2,
                'executive_division_id' => 1,
            ],
            [
                'citizen_id' => '3910500084943',
                'prefix' => 'นาย',
                'first_name' => 'เสรี',
                'last_name' => 'ภักดี',
                'full_name' => 'นายเสรี ภักดี',
                'position' => 'รองผู้อำนวยการ',
                'source_dept_id' => 'SADD004',
                'email' => null,
                'phone' => '0815983828',
                'is_active' => true,
                'telegram_chat_id' => '8478275511',
                'password' => '0815983828',
                'role' => 'executive',
                'executive_position_id' => 2,
                'executive_division_id' => 3,
            ],
        ];

        DB::transaction(function () use ($items) {
            foreach ($items as $item) {
                $user = $this->findOrCreateUser($item, 'executive');

                Executive::updateOrCreate(
                    ['citizen_id' => $item['citizen_id']],
                    [
                        'user_id' => $user->id,
                        'executive_division_id' => $item['executive_division_id'],
                        'executive_position_id' => $item['executive_position_id'],
                        'prefix' => $item['prefix'],
                        'first_name' => $item['first_name'],
                        'last_name' => $item['last_name'],
                        'phone' => $item['phone'],
                        'email' => $this->emailOrNull($item['email'] ?? null),
                        'is_active' => $item['is_active'],
                    ]
                );

                // $item['telegram_chat_id'] เก็บไว้เป็น source data ก่อน ยังไม่บันทึกลงตาราง
            }
        });
    }

    private function emailOrNull(?string $email): ?string
    {
        $email = trim((string) $email);

        return $email === '' ? null : $email;
    }

    private function findOrCreateUser(array $item, string $role): User
    {
        $email = $this->emailOrNull($item['email'] ?? null);
        $username = trim((string) ($item['citizen_id'] ?? ''));

        $user = User::query()
            ->where('username', $username)
            ->when($email, fn($query) => $query->orWhere('email', $email))
            ->first();

        $payload = [
            'name' => $item['full_name'],
            'username' => $username,
            'email' => $email,
            'password' => Hash::make($item['password'] ?: $username),
        ];

        if ($user) {
            $user->update($payload);
        } else {
            $user = User::create($payload);
        }

        if (! $user->hasRole($role)) {
            $user->assignRole($role);
        }

        return $user;
    }
}
