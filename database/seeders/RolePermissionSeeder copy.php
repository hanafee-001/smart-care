<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        /*
        |--------------------------------------------------------------------------
        | Reset Permission Cache
        |--------------------------------------------------------------------------
        */
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        /*
        |--------------------------------------------------------------------------
        | Optional: Reset Role / Permission Data
        |--------------------------------------------------------------------------
        */
        // $this->resetRolesAndPermissions();

        /*
        |--------------------------------------------------------------------------
        | Permissions
        |--------------------------------------------------------------------------
        */
        $permissions = [
            'system.manage',

            'dashboard.view',

            'users.view',
            'users.create',
            'users.edit',
            'users.delete',
            'users.assign-role',
            'users.reset-password',

            'departments.view',
            'departments.create',
            'departments.edit',
            'departments.delete',

            'programs.view',
            'programs.create',
            'programs.edit',
            'programs.delete',

            'groups.view',
            'groups.create',
            'groups.edit',
            'groups.delete',

            'teachers.view',
            'teachers.create',
            'teachers.edit',
            'teachers.delete',

            'students.view',
            'students.create',
            'students.edit',
            'students.delete',

            'schedules.view',
            'schedules.create',
            'schedules.edit',
            'schedules.delete',

            'roles.view',
            'roles.create',
            'roles.edit',
            'roles.delete',

            'permissions.view',

            'academic-years.view',
            'academic-years.create',
            'academic-years.edit',
            'academic-years.delete',

            'executives.view',
            'executives.create',
            'executives.edit',
            'executives.delete',

            'executive-divisions.view',
            'executive-divisions.create',
            'executive-divisions.edit',
            'executive-divisions.delete',

            'executive-positions.view',
            'executive-positions.create',
            'executive-positions.edit',
            'executive-positions.delete',

            'executive-dashboard.view',
            'executive-reports.view',

            'guardians.view',
            'guardians.create',
            'guardians.edit',
            'guardians.delete',

            'subjects.view',
            'subjects.create',
            'subjects.edit',
            'subjects.delete',
            'subjects.import',
            'subjects.export',

            // ==============================
            // Class Schedules Permissions
            // ==============================
            'class-schedules.view',
            'class-schedules.create',
            'class-schedules.edit',
            'class-schedules.delete',

            // ==============================
            // Subjects Permissions
            // ==============================
            'subjects.view',
            'subjects.create',
            'subjects.edit',
            'subjects.delete',

            // ==============================
            // Enrollments Permissions
            // ==============================
            'enrollments.view',
            'enrollments.create',
            'enrollments.edit',
            'enrollments.delete',

            // ==============================
            // Attendance Permissions
            // ==============================
            'attendance.view',
            'attendance.create',
            'attendance.edit',
            'attendance.delete',

            // ==============================
            // Advisor Students Permissions
            // ==============================
            'advisor-students.view',
            'advisor-students.create',
            'advisor-students.edit',
            'advisor-students.delete',
            'advisor-students.import',
            'advisor-guardians.manage',
            'advisor-enrollments.manage',

            // =========================
            // ADMIN ATTENDANCE
            // =========================
            'attendance.view',
            'attendance.create',
            'attendance.edit',
            'attendance.delete',
            'attendance.report',
            'attendance.lock',
            'attendance.reopen',

            // =========================
            // SPA
            // =========================
            'spa-dashboard.view',

            // =========================
            // TEACHER ATTENDANCE
            // =========================
            'teacher-attendance.view',
            'teacher-attendance.check',
            'teacher-attendance.edit',
            'teacher-attendance.submit',

            'teacher-enrollments.view',
            'teacher-enrollments.manage',
            'teacher-enrollments.drop',
            'teacher-enrollments.restore',

            // =========================
            // ADVISOR
            // =========================
            'advisor-attendance.view',
            'advisor-attendance.report',

            // ========================================
            // Teacher Class Schedules
            // ========================================
            'teacher-class-schedules.view',
            'teacher-class-schedules.create',
            'teacher-class-schedules.edit',
            'teacher-class-schedules.delete',

        ];

        foreach ($permissions as $permissionName) {

            Permission::updateOrCreate(
                [
                    'name' => $permissionName,
                    'guard_name' => 'web',
                ],
                [
                    'name' => $permissionName,
                    'guard_name' => 'web',
                ]
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Role Labels
        |--------------------------------------------------------------------------
        */
        $roleLabels = [
            'programmer' => [
                'display_name_th' => 'โปรแกรมเมอร์',
                'display_name_en' => 'Programmer',
                'sort_order' => 1,
            ],
            'admin' => [
                'display_name_th' => 'ผู้ดูแลระบบ',
                'display_name_en' => 'Administrator',
                'sort_order' => 2,
            ],
            'executive' => [
                'display_name_th' => 'ผู้บริหาร',
                'display_name_en' => 'Executive',
                'sort_order' => 3,
            ],
            'teacher' => [
                'display_name_th' => 'ครู',
                'display_name_en' => 'Teacher',
                'sort_order' => 4,
            ],
            'officer' => [
                'display_name_th' => 'เจ้าหน้าที่',
                'display_name_en' => 'Officer',
                'sort_order' => 5,
            ],
            'student' => [
                'display_name_th' => 'นักเรียน / นักศึกษา',
                'display_name_en' => 'Student',
                'sort_order' => 6,
            ],
            'guardian' => [
                'display_name_th' => 'ผู้ปกครอง',
                'display_name_en' => 'Guardian',
                'sort_order' => 7,
            ],
        ];

        /*
        |--------------------------------------------------------------------------
        | Roles & Permissions
        |--------------------------------------------------------------------------
        */
        $roles = [

            'programmer' => $permissions,

            'admin' => [

                'dashboard.view',
                'spa-dashboard.view',

                'users.view',
                'users.create',
                'users.edit',

                'departments.view',
                'departments.create',
                'departments.edit',
                'departments.delete',

                'programs.view',
                'programs.create',
                'programs.edit',
                'programs.delete',

                'groups.view',
                'groups.create',
                'groups.edit',
                'groups.delete',

                'teachers.view',
                'teachers.create',
                'teachers.edit',
                'teachers.delete',

                'students.view',
                'students.create',
                'students.edit',
                'students.delete',

                'schedules.view',
                'schedules.create',
                'schedules.edit',
                'schedules.delete',

                'academic-years.view',
                'academic-years.create',
                'academic-years.edit',

                'executives.view',
                'executives.create',
                'executives.edit',
                'executives.delete',

                'executive-divisions.view',
                'executive-divisions.create',
                'executive-divisions.edit',
                'executive-divisions.delete',

                'executive-positions.view',
                'executive-positions.create',
                'executive-positions.edit',
                'executive-positions.delete',

                'guardians.view',
                'guardians.create',
                'guardians.edit',
                'guardians.delete',

                'subjects.view',
                'subjects.create',
                'subjects.edit',
                'subjects.delete',
                'subjects.import',
                'subjects.export',

                // ==============================
                // Class Schedules Permissions
                // ==============================

                'class-schedules.view',
                'class-schedules.create',
                'class-schedules.edit',
                'class-schedules.delete',

                // ==============================
                // Subjects Permissions
                // ==============================

                'subjects.view',
                'subjects.create',
                'subjects.edit',
                'subjects.delete',

                // ==============================
                // Enrollments Permissions
                // ==============================

                'enrollments.view',
                'enrollments.create',
                'enrollments.edit',
                'enrollments.delete',

                // ==============================
                // Attendance Permissions
                // ==============================

                'attendance.view',
                'attendance.create',
                'attendance.edit',
                'attendance.delete',
                'attendance.report',
                'attendance.lock',
                'attendance.reopen',
            ],

            'officer' => [

                'spa-dashboard.view',

                'departments.view',

                'programs.view',

                'groups.view',

                'teachers.view',
                'teachers.create',
                'teachers.edit',

                'students.view',
                'students.create',
                'students.edit',

                'schedules.view',
                'schedules.create',
                'schedules.edit',

                'academic-years.view',

                'executives.view',
                'executives.create',
                'executives.edit',

                'executive-divisions.view',
                'executive-positions.view',

                'guardians.view',
                'guardians.create',
                'guardians.edit',
                'guardians.delete',

                'enrollments.view',
                'enrollments.create',
                'enrollments.edit'
            ],

            'teacher' => [

                'spa-dashboard.view',

                'departments.view',

                'programs.view',

                'groups.view',

                'students.view',

                'schedules.view',

                'enrollments.view',

                'teacher-attendance.view',
                'teacher-attendance.check',
                'teacher-attendance.edit',
                'teacher-attendance.submit',

                'teacher-enrollments.view',
                'teacher-enrollments.manage',
                'teacher-enrollments.drop',
                'teacher-enrollments.restore',

                'advisor-attendance.view',
                'advisor-attendance.report',

                'advisor-students.view',
                'advisor-students.create',
                'advisor-students.edit',
                'advisor-students.delete',
                'advisor-students.import',
                'advisor-guardians.manage',
                'advisor-enrollments.manage',

                // ========================================
                // Teacher Class Schedules
                // ========================================
                'teacher-class-schedules.view',
                'teacher-class-schedules.create',
                'teacher-class-schedules.edit',
                'teacher-class-schedules.delete',
            ],

            'executive' => [

                'spa-dashboard.view',
                'executive-dashboard.view',
                'executive-reports.view',

                'departments.view',
                'programs.view',
                'groups.view',
                'teachers.view',
                'students.view',
                'schedules.view',
                'academic-years.view',

                'executives.view',
                'executive-divisions.view',
                'executive-positions.view',

                'enrollments.view',

                'attendance.view',
                'attendance.report',
                'advisor-attendance.report',
            ],
            'student' => [
                'spa-dashboard.view',
            ],

            'guardian' => [
                'spa-dashboard.view',
            ],
        ];

        foreach ($roles as $roleName => $rolePermissions) {

            $roleData = $roleLabels[$roleName] ?? [];

            $role = Role::updateOrCreate(
                [
                    'name' => $roleName,
                    'guard_name' => 'web',
                ],
                [
                    'display_name_th' => $roleData['display_name_th'] ?? null,
                    'display_name_en' => $roleData['display_name_en'] ?? null,
                    'sort_order' => $roleData['sort_order'] ?? 0,
                ]
            );

            $role->syncPermissions($rolePermissions);
        }

        /*
        |--------------------------------------------------------------------------
        | Optional: Assign Role To Users
        |--------------------------------------------------------------------------
        */
        // $this->assignRolesToUsers();

        app()[PermissionRegistrar::class]->forgetCachedPermissions();
    }

    private function resetRolesAndPermissions(): void
    {
        /*
        |--------------------------------------------------------------------------
        | Reset Model Role / Permission Relations
        |--------------------------------------------------------------------------
        */
        DB::table('model_has_roles')->delete();
        DB::table('model_has_permissions')->delete();
        DB::table('role_has_permissions')->delete();

        /*
        |--------------------------------------------------------------------------
        | Reset Role / Permission Master Data
        |--------------------------------------------------------------------------
        */
        Role::query()->delete();
        Permission::query()->delete();
    }

    private function assignRolesToUsers(): void
    {
        $users = [

            [
                'email' => 'rapattorn.yvc@gmail.com',
                'role' => 'programmer',
            ],
            [
                'email' => 'rapattornc@gmail.com',
                'role' => 'teacher',
            ],

            [
                'email' => 'farid@yvc.ac.th',
                'role' => 'teacher',
            ],
            // [
            //     'email' => 'prakaikew@yvc.ac.th',
            //     'role' => 'executive',
            // ],
        ];

        foreach ($users as $item) {

            $user = User::where('email', $item['email'])->first();

            if (!$user) {
                continue;
            }

            $user->syncRoles([$item['role']]);
        }
    }
}
