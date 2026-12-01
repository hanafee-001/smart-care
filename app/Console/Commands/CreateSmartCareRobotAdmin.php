<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Support\Robot\RobotDatabaseSafety as Safety;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use RuntimeException;
use Throwable;

class CreateSmartCareRobotAdmin extends Command
{
    protected $signature = 'smartcare:robot-create-admin';

    protected $description = 'Create a new DEMO admin in the prepared local Smart Care Robot database';

    public function handle(): int
    {
        try {
            Safety::assertLocalEnvironment(true);
            Safety::assertSchemaExact();
            if (!File::exists(Safety::markerPath())) {
                throw new RuntimeException('ยังไม่พบ prepared.json กรุณา Prepare ฐานสำเนาก่อน');
            }
            $role = DB::connection('mysql')->table('roles')
                ->where('name', 'admin')->where('guard_name', 'web')->first();
            if (!$role) {
                throw new RuntimeException('ไม่พบ role admin ของ guard web; ต้องตรวจโครงสร้าง Role ก่อน');
            }
            if (DB::connection('mysql')->table('users')->where('username', 'robot.admin')->exists()) {
                throw new RuntimeException('บัญชี robot.admin มีอยู่แล้ว ไม่สร้างซ้ำ');
            }

            $this->info('สร้างบัญชีผู้ดูแล DEMO ใหม่ (ไม่ใช่ Production)');
            $password = $this->secret('รหัสผ่านใหม่ (ขั้นต่ำ 14 ตัวอักษร)');
            $again = $this->secret('ยืนยันรหัสผ่านอีกครั้ง');
            if (!is_string($password) || mb_strlen($password) < 14 || $password !== $again) {
                throw new RuntimeException('รหัสผ่านสั้นเกินไปหรือรหัสยืนยันไม่ตรงกัน');
            }
            $hash = Hash::make($password);
            unset($password, $again);

            DB::connection('mysql')->transaction(function () use ($hash) {
                $id = DB::connection('mysql')->table('users')->insertGetId([
                    'name' => 'ผู้ดูแล Smart Care Robot',
                    'username' => 'robot.admin',
                    'email' => null,
                    'email_verified_at' => null,
                    'password' => $hash,
                    'remember_token' => null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                $user = User::findOrFail($id);
                if (!method_exists($user, 'assignRole')) {
                    throw new RuntimeException('Model User ไม่ได้ใช้ Spatie HasRoles; ต้องตรวจโปรเจกต์ก่อน');
                }
                $user->assignRole('admin');
            });
            $this->info('สร้างบัญชี DEMO สำเร็จ: username = robot.admin');
            $this->warn('ใช้รหัสผ่านที่กรอกเองเท่านั้น ห้าม Commit หรือแชร์รหัสผ่านผ่านแชท');
            return 0;
        } catch (Throwable $e) {
            $this->error('หยุดการทำงาน: '.$e->getMessage());
            return 1;
        }
    }
}
