<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class TeachingSupervisionReturnSubmissionPermissionSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $updateData = [];

        if (Schema::hasColumn('permissions', 'display_name_th')) {
            $updateData['display_name_th'] = 'ส่งข้อมูลนิเทศกลับให้ครูแก้ไข';
        }

        if (Schema::hasColumn('permissions', 'display_name_en')) {
            $updateData['display_name_en'] = 'Return supervision submission for revision';
        }

        if (Schema::hasColumn('permissions', 'group')) {
            $updateData['group'] = 'teaching-supervision';
        }

        $permission = Permission::updateOrCreate(
            [
                'name' => 'teaching-supervision.return-submission',
                'guard_name' => 'web',
            ],
            $updateData
        );

        /*
         * ให้สิทธิ์ใหม่กับทุก Role ที่มีสิทธิ์ติดตามสถานะอยู่แล้ว
         * เช่น programmer และ teaching_supervision_manager
         */
        Role::query()
            ->whereHas('permissions', function ($query) {
                $query->where('name', 'teaching-supervision.track')
                    ->where('guard_name', 'web');
            })
            ->get()
            ->each(fn (Role $role) => $role->givePermissionTo($permission));

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
