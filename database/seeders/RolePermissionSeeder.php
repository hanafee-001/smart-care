<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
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
        | Permission Groups
        |--------------------------------------------------------------------------
        */
        $permissionGroups = $this->permissionGroups();
        $permissions = $this->allPermissions($permissionGroups);

        $sortOrder = 1;

        foreach ($permissionGroups as $groupKey => $group) {
            foreach (array_unique($group['permissions']) as $permissionName) {
                $meta = $this->permissionMeta($permissionName, $groupKey);

                $updateData = [];

                if (Schema::hasColumn('permissions', 'display_name_th')) {
                    $updateData['display_name_th'] = $meta['display_name_th'];
                }

                if (Schema::hasColumn('permissions', 'display_name_en')) {
                    $updateData['display_name_en'] = $meta['display_name_en'];
                }

                if (Schema::hasColumn('permissions', 'group')) {
                    $updateData['group'] = $groupKey;
                }

                if (Schema::hasColumn('permissions', 'sort_order')) {
                    $updateData['sort_order'] = $sortOrder;
                }

                Permission::updateOrCreate(
                    [
                        'name' => $permissionName,
                        'guard_name' => 'web',
                    ],
                    $updateData
                );

                $sortOrder++;
            }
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
            'teaching_supervision_manager' => [
                'display_name_th' => 'ผู้ดูแลการนิเทศการสอน',
                'display_name_en' => 'Teaching Supervision Manager',
                'sort_order' => 6,
            ],
            'student' => [
                'display_name_th' => 'นักเรียน / นักศึกษา',
                'display_name_en' => 'Student',
                'sort_order' => 7,
            ],
            'guardian' => [
                'display_name_th' => 'ผู้ปกครอง',
                'display_name_en' => 'Guardian',
                'sort_order' => 8,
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
                ...$this->permissionsFromGroups($permissionGroups, [
                    'dashboard',
                    'user-management',
                    'master-data',
                    'people',
                    'academic',
                    'attendance-admin',
                    'morning-assembly',
                    'notifications',
                ]),
            ],

            'officer' => [
                'spa-dashboard.view',

                'departments.view',
                'programs.view',
                'groups.view',
                'academic-years.view',

                'teachers.view',
                'teachers.create',
                'teachers.edit',

                'students.view',
                'students.create',
                'students.edit',
                'students.import',

                'guardians.view',
                'guardians.create',
                'guardians.edit',
                'guardians.delete',

                'executives.view',
                'executives.create',
                'executives.edit',
                'executive-divisions.view',
                'executive-positions.view',

                'schedules.view',
                'schedules.create',
                'schedules.edit',

                'enrollments.view',
                'enrollments.create',
                'enrollments.edit',

                'attendance.view',
                'attendance.report',

                'teaching-supervision.view',
                'teaching-supervision.view-assigned',
                'teaching-supervision.evaluate',
                'teaching-supervision.approve-team-result',

                'notifications.view',
                'notifications.view-all',
                'notifications.send',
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

                'morning-assembly.view',
                'morning-assembly.check',
                'morning-assembly.edit',
                'morning-assembly.submit',
                'morning-assembly.report',
                'morning-assembly.settings',

                'advisor-students.view',
                'advisor-students.create',
                'advisor-students.edit',
                'advisor-students.delete',
                'advisor-students.import',
                'advisor-students.guardians.view',
                'advisor-students.guardians.manage',
                'advisor-students.guardians.account.manage',

                'advisor-guardians.manage',
                'advisor-enrollments.manage',

                'teacher-class-schedules.view',
                'teacher-class-schedules.create',
                'teacher-class-schedules.edit',
                'teacher-class-schedules.delete',

                'teaching-supervision.view',
                'teaching-supervision.submit',
                'teaching-supervision.edit-own',
                'teaching-supervision.view-own-result',
                'teaching-supervision.view-assigned',
                'teaching-supervision.evaluate',
                'teaching-supervision.approve-team-result',

                'notifications.view',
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
                'guardians.view',
                'schedules.view',
                'academic-years.view',

                'executives.view',
                'executive-divisions.view',
                'executive-positions.view',

                'subjects.view',
                'class-schedules.view',
                'enrollments.view',

                'attendance.view',
                'attendance.report',
                'advisor-attendance.report',

                'teaching-supervision.view',
                'teaching-supervision.view-assigned',
                'teaching-supervision.evaluate',
                'teaching-supervision.approve-team-result',

                'notifications.view',
                'notifications.view-all',
            ],

            'teaching_supervision_manager' => [
                'teaching-supervision.view',
                'teaching-supervision.manage-cycles',
                'teaching-supervision.manage-forms',
                'teaching-supervision.manage-teams',
                'teaching-supervision.manage-assignments',
                'teaching-supervision.track',
                'teaching-supervision.return-submission',
                'teaching-supervision.release-results',
                'teaching-supervision.view-reports',
            ],

            'student' => [
                'spa-dashboard.view',
                'notifications.view',
            ],

            'guardian' => [
                'spa-dashboard.view',
                'guardian-attendance.view',
                'notifications.view',
            ],
        ];

        foreach ($roles as $roleName => $rolePermissions) {
            $roleData = $roleLabels[$roleName] ?? [];

            $roleUpdateData = [];

            if (Schema::hasColumn('roles', 'display_name_th')) {
                $roleUpdateData['display_name_th'] = $roleData['display_name_th'] ?? null;
            }

            if (Schema::hasColumn('roles', 'display_name_en')) {
                $roleUpdateData['display_name_en'] = $roleData['display_name_en'] ?? null;
            }

            if (Schema::hasColumn('roles', 'sort_order')) {
                $roleUpdateData['sort_order'] = $roleData['sort_order'] ?? 0;
            }

            $role = Role::updateOrCreate(
                [
                    'name' => $roleName,
                    'guard_name' => 'web',
                ],
                $roleUpdateData
            );

            $role->syncPermissions(array_values(array_unique($rolePermissions)));
        }

        /*
        |--------------------------------------------------------------------------
        | Optional: Assign Role To Users
        |--------------------------------------------------------------------------
        */
        // $this->assignRolesToUsers();

        app()[PermissionRegistrar::class]->forgetCachedPermissions();
    }

    private function permissionGroups(): array
    {
        return [
            'system' => [
                'label_th' => 'ระบบ',
                'label_en' => 'System',
                'permissions' => [
                    'system.manage',
                ],
            ],

            'dashboard' => [
                'label_th' => 'แดชบอร์ด',
                'label_en' => 'Dashboard',
                'permissions' => [
                    'dashboard.view',
                    'spa-dashboard.view',
                    'executive-dashboard.view',
                    'executive-reports.view',
                ],
            ],

            'user-management' => [
                'label_th' => 'ผู้ใช้ บทบาท และสิทธิ์',
                'label_en' => 'User, Role & Permission Management',
                'permissions' => [
                    'users.view',
                    'users.create',
                    'users.edit',
                    'users.delete',
                    'users.assign-role',
                    'users.reset-password',

                    'roles.view',
                    'roles.create',
                    'roles.edit',
                    'roles.delete',

                    'permissions.view',
                ],
            ],

            'master-data' => [
                'label_th' => 'ข้อมูลพื้นฐาน',
                'label_en' => 'Master Data',
                'permissions' => [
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

                    'academic-years.view',
                    'academic-years.create',
                    'academic-years.edit',
                    'academic-years.delete',
                ],
            ],

            'people' => [
                'label_th' => 'ข้อมูลบุคคล',
                'label_en' => 'People',
                'permissions' => [
                    'teachers.view',
                    'teachers.create',
                    'teachers.edit',
                    'teachers.delete',

                    'students.view',
                    'students.create',
                    'students.edit',
                    'students.delete',
                    'students.import',

                    'guardians.view',
                    'guardians.create',
                    'guardians.edit',
                    'guardians.delete',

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
                ],
            ],

            'academic' => [
                'label_th' => 'วิชาการ',
                'label_en' => 'Academic',
                'permissions' => [
                    'subjects.view',
                    'subjects.create',
                    'subjects.edit',
                    'subjects.delete',
                    'subjects.import',
                    'subjects.export',

                    'schedules.view',
                    'schedules.create',
                    'schedules.edit',
                    'schedules.delete',

                    'class-schedules.view',
                    'class-schedules.create',
                    'class-schedules.edit',
                    'class-schedules.delete',

                    'enrollments.view',
                    'enrollments.create',
                    'enrollments.edit',
                    'enrollments.delete',
                ],
            ],

            'attendance-admin' => [
                'label_th' => 'การเช็คชื่อ ฝั่งผู้ดูแล',
                'label_en' => 'Attendance Administration',
                'permissions' => [
                    'attendance.view',
                    'attendance.create',
                    'attendance.edit',
                    'attendance.delete',
                    'attendance.report',
                    'attendance.lock',
                    'attendance.reopen',
                ],
            ],

            'teacher-attendance' => [
                'label_th' => 'การเช็คชื่อของครู',
                'label_en' => 'Teacher Attendance',
                'permissions' => [
                    'teacher-attendance.view',
                    'teacher-attendance.check',
                    'teacher-attendance.edit',
                    'teacher-attendance.submit',
                ],
            ],

            'teacher-work' => [
                'label_th' => 'งานครูผู้สอน',
                'label_en' => 'Teacher Work',
                'permissions' => [
                    'teacher-enrollments.view',
                    'teacher-enrollments.manage',
                    'teacher-enrollments.drop',
                    'teacher-enrollments.restore',

                    'teacher-class-schedules.view',
                    'teacher-class-schedules.create',
                    'teacher-class-schedules.edit',
                    'teacher-class-schedules.delete',
                    // เพิ่มลง permission กลาง แต่ยังไม่มอบให้ role ครูทุกคน
                    'teacher-class-schedules.import-subjects',
                ],
            ],

            'advisor' => [
                'label_th' => 'งานครูที่ปรึกษา',
                'label_en' => 'Advisor Work',
                'permissions' => [
                    'advisor-attendance.view',
                    'advisor-attendance.report',

                    'advisor-students.view',
                    'advisor-students.create',
                    'advisor-students.edit',
                    'advisor-students.delete',
                    'advisor-students.import',
                    'advisor-students.guardians.view',
                    'advisor-students.guardians.manage',
                    'advisor-students.guardians.account.manage',

                    'advisor-guardians.manage',
                    'advisor-enrollments.manage',
                ],
            ],
            'morning-assembly' => [
                'label_th' => 'เช็คชื่อหน้าเสาธง',
                'label_en' => 'Morning Assembly',
                'permissions' => [
                    'morning-assembly.view',
                    'morning-assembly.check',
                    'morning-assembly.edit',
                    'morning-assembly.submit',
                    'morning-assembly.report',
                    'morning-assembly.settings',
                ],
            ],
            'teaching-supervision' => [
                'label_th' => 'นิเทศการสอน',
                'label_en' => 'Teaching Supervision',
                'permissions' => [
                    'teaching-supervision.view',
                    'teaching-supervision.submit',
                    'teaching-supervision.edit-own',
                    'teaching-supervision.view-own-result',

                    'teaching-supervision.view-assigned',
                    'teaching-supervision.evaluate',
                    'teaching-supervision.approve-team-result',

                    'teaching-supervision.manage-cycles',
                    'teaching-supervision.manage-forms',
                    'teaching-supervision.manage-teams',
                    'teaching-supervision.manage-assignments',
                    'teaching-supervision.track',
                    'teaching-supervision.return-submission',
                    'teaching-supervision.release-results',
                    'teaching-supervision.view-reports',
                ],
            ],

            'guardian' => [
                'label_th' => 'งานผู้ปกครอง',
                'label_en' => 'Guardian Work',
                'permissions' => [
                    'guardian-attendance.view',
                ],
            ],

            'notifications' => [
                'label_th' => 'การแจ้งเตือน',
                'label_en' => 'Notifications',
                'permissions' => [
                    'notifications.view',
                    'notifications.view-all',
                    'notifications.send',
                    'notifications.schedule',
                    'notifications.manage-types',
                    'notifications.manage-rules',
                    'notifications.delete',
                ],
            ],
        ];
    }

    private function allPermissions(array $permissionGroups): array
    {
        $permissions = [];

        foreach ($permissionGroups as $group) {
            $permissions = [
                ...$permissions,
                ...$group['permissions'],
            ];
        }

        return array_values(array_unique($permissions));
    }

    private function permissionsFromGroups(array $permissionGroups, array $groupKeys): array
    {
        $permissions = [];

        foreach ($groupKeys as $groupKey) {
            if (!isset($permissionGroups[$groupKey])) {
                continue;
            }

            $permissions = [
                ...$permissions,
                ...$permissionGroups[$groupKey]['permissions'],
            ];
        }

        return array_values(array_unique($permissions));
    }

    private function permissionMeta(string $permissionName, string $groupKey): array
    {
        $customLabels = [
            'system.manage' => [
                'display_name_th' => 'จัดการระบบ',
                'display_name_en' => 'Manage system',
            ],

            'dashboard.view' => [
                'display_name_th' => 'ดูแดชบอร์ดผู้ดูแลระบบ',
                'display_name_en' => 'View admin dashboard',
            ],
            'spa-dashboard.view' => [
                'display_name_th' => 'ดูแดชบอร์ดผู้ใช้งาน',
                'display_name_en' => 'View user dashboard',
            ],
            'executive-dashboard.view' => [
                'display_name_th' => 'ดูแดชบอร์ดผู้บริหาร',
                'display_name_en' => 'View executive dashboard',
            ],
            'executive-reports.view' => [
                'display_name_th' => 'ดูรายงานผู้บริหาร',
                'display_name_en' => 'View executive reports',
            ],

            'users.assign-role' => [
                'display_name_th' => 'กำหนดบทบาทผู้ใช้',
                'display_name_en' => 'Assign user roles',
            ],
            'users.reset-password' => [
                'display_name_th' => 'รีเซ็ตรหัสผ่านผู้ใช้',
                'display_name_en' => 'Reset user password',
            ],

            'attendance.report' => [
                'display_name_th' => 'ดูรายงานการเช็คชื่อ',
                'display_name_en' => 'View attendance reports',
            ],
            'attendance.lock' => [
                'display_name_th' => 'ล็อกผลการเช็คชื่อ',
                'display_name_en' => 'Lock attendance',
            ],
            'attendance.reopen' => [
                'display_name_th' => 'เปิดผลเช็คชื่อให้แก้ไขอีกครั้ง',
                'display_name_en' => 'Reopen attendance',
            ],

            'teacher-attendance.view' => [
                'display_name_th' => 'ดูหน้าการเช็คชื่อของครู',
                'display_name_en' => 'View teacher attendance',
            ],
            'teacher-attendance.check' => [
                'display_name_th' => 'เช็คชื่อเข้าเรียน',
                'display_name_en' => 'Check attendance',
            ],
            'teacher-attendance.edit' => [
                'display_name_th' => 'แก้ไขผลการเช็คชื่อ',
                'display_name_en' => 'Edit attendance records',
            ],
            'teacher-attendance.submit' => [
                'display_name_th' => 'ส่งผลการเช็คชื่อ',
                'display_name_en' => 'Submit attendance',
            ],

            'morning-assembly.view' => [
                'display_name_th' => 'ดูหน้าเช็คชื่อหน้าเสาธง',
                'display_name_en' => 'View morning assembly',
            ],
            'morning-assembly.check' => [
                'display_name_th' => 'เช็คชื่อหน้าเสาธง',
                'display_name_en' => 'Check morning assembly attendance',
            ],
            'morning-assembly.edit' => [
                'display_name_th' => 'แก้ไขผลเช็คชื่อหน้าเสาธง',
                'display_name_en' => 'Edit morning assembly records',
            ],
            'morning-assembly.submit' => [
                'display_name_th' => 'ส่งผลเช็คชื่อหน้าเสาธง',
                'display_name_en' => 'Submit morning assembly attendance',
            ],
            'morning-assembly.report' => [
                'display_name_th' => 'ดูรายงานเช็คชื่อหน้าเสาธง',
                'display_name_en' => 'View morning assembly reports',
            ],
            'morning-assembly.settings' => [
                'display_name_th' => 'ตั้งค่ากลุ่มเข้าแถวหน้าเสาธง',
                'display_name_en' => 'Manage morning assembly settings',
            ],

            'teacher-class-schedules.import-subjects' => [
                'display_name_th' => 'สร้างรายวิชาใหม่ระหว่างนำเข้าตารางสอน PDF',
                'display_name_en' => 'Create subjects when importing teacher schedule PDF',
            ],

            'teacher-enrollments.manage' => [
                'display_name_th' => 'จัดการลงทะเบียนเรียนของครู',
                'display_name_en' => 'Manage teacher enrollments',
            ],
            'teacher-enrollments.drop' => [
                'display_name_th' => 'ถอนรายวิชาของนักเรียน',
                'display_name_en' => 'Drop student enrollment',
            ],
            'teacher-enrollments.restore' => [
                'display_name_th' => 'กู้คืนการลงทะเบียนเรียน',
                'display_name_en' => 'Restore enrollment',
            ],

            'advisor-attendance.report' => [
                'display_name_th' => 'ดูรายงานเช็คชื่อกลุ่มที่ปรึกษา',
                'display_name_en' => 'View advisor attendance reports',
            ],
            'advisor-students.guardians.view' => [
                'display_name_th' => 'ดูผู้ปกครองของนักเรียนที่ปรึกษา',
                'display_name_en' => 'View advisor student guardians',
            ],
            'advisor-students.guardians.manage' => [
                'display_name_th' => 'จัดการผู้ปกครองของนักเรียนที่ปรึกษา',
                'display_name_en' => 'Manage advisor student guardians',
            ],
            'advisor-students.guardians.account.manage' => [
                'display_name_th' => 'สร้างบัญชีผู้ปกครองของนักเรียนที่ปรึกษา',
                'display_name_en' => 'Manage advisor student guardian accounts',
            ],
            'advisor-guardians.manage' => [
                'display_name_th' => 'จัดการผู้ปกครองของนักเรียนที่ปรึกษา',
                'display_name_en' => 'Manage advisor student guardians',
            ],
            'advisor-enrollments.manage' => [
                'display_name_th' => 'จัดการลงทะเบียนของนักเรียนที่ปรึกษา',
                'display_name_en' => 'Manage advisor student enrollments',
            ],

            'guardian-attendance.view' => [
                'display_name_th' => 'ดูการเข้าเรียนของบุตรหลาน',
                'display_name_en' => 'View child attendance',
            ],

            'teaching-supervision.view' => [
                'display_name_th' => 'เข้าใช้งานโมดูลนิเทศการสอน',
                'display_name_en' => 'Access teaching supervision module',
            ],
            'teaching-supervision.submit' => [
                'display_name_th' => 'ส่งข้อมูลรับการนิเทศของตนเอง',
                'display_name_en' => 'Submit own supervision information',
            ],
            'teaching-supervision.edit-own' => [
                'display_name_th' => 'แก้ไขข้อมูลรับการนิเทศของตนเอง',
                'display_name_en' => 'Edit own supervision information',
            ],
            'teaching-supervision.view-own-result' => [
                'display_name_th' => 'ดูผลการนิเทศของตนเอง',
                'display_name_en' => 'View own supervision result',
            ],
            'teaching-supervision.view-assigned' => [
                'display_name_th' => 'ดูงานนิเทศที่ได้รับมอบหมาย',
                'display_name_en' => 'View assigned supervision work',
            ],
            'teaching-supervision.evaluate' => [
                'display_name_th' => 'ประเมินการนิเทศการสอน',
                'display_name_en' => 'Evaluate teaching supervision',
            ],
            'teaching-supervision.approve-team-result' => [
                'display_name_th' => 'รับรองผลการนิเทศของชุดกรรมการ',
                'display_name_en' => 'Approve team supervision result',
            ],
            'teaching-supervision.manage-cycles' => [
                'display_name_th' => 'จัดการรอบนิเทศการสอน',
                'display_name_en' => 'Manage teaching supervision cycles',
            ],
            'teaching-supervision.manage-forms' => [
                'display_name_th' => 'จัดการแบบประเมินนิเทศการสอน',
                'display_name_en' => 'Manage teaching supervision forms',
            ],
            'teaching-supervision.manage-teams' => [
                'display_name_th' => 'จัดการชุดคณะกรรมการนิเทศ',
                'display_name_en' => 'Manage teaching supervision teams',
            ],
            'teaching-supervision.manage-assignments' => [
                'display_name_th' => 'จัดสรรครูให้ชุดคณะกรรมการ',
                'display_name_en' => 'Manage teacher supervision assignments',
            ],
            'teaching-supervision.track' => [
                'display_name_th' => 'ติดตามสถานะการนิเทศการสอน',
                'display_name_en' => 'Track teaching supervision status',
            ],
            'teaching-supervision.return-submission' => [
                'display_name_th' => 'ส่งข้อมูลนิเทศกลับให้ครูแก้ไข',
                'display_name_en' => 'Return supervision submission for revision',
            ],
            'teaching-supervision.release-results' => [
                'display_name_th' => 'เผยแพร่ผลการนิเทศการสอน',
                'display_name_en' => 'Release teaching supervision results',
            ],
            'teaching-supervision.view-reports' => [
                'display_name_th' => 'ดูรายงานการนิเทศการสอน',
                'display_name_en' => 'View teaching supervision reports',
            ],

            'notifications.view' => [
                'display_name_th' => 'ดูการแจ้งเตือนของตนเอง',
                'display_name_en' => 'View own notifications',
            ],
            'notifications.view-all' => [
                'display_name_th' => 'ดูประวัติการแจ้งเตือนทั้งหมด',
                'display_name_en' => 'View all notification history',
            ],
            'notifications.send' => [
                'display_name_th' => 'ส่งการแจ้งเตือน',
                'display_name_en' => 'Send notifications',
            ],
            'notifications.schedule' => [
                'display_name_th' => 'ตั้งเวลาส่งการแจ้งเตือน',
                'display_name_en' => 'Schedule notifications',
            ],
            'notifications.manage-types' => [
                'display_name_th' => 'จัดการประเภทการแจ้งเตือน',
                'display_name_en' => 'Manage notification types',
            ],
            'notifications.manage-rules' => [
                'display_name_th' => 'จัดการกฎการแจ้งเตือน',
                'display_name_en' => 'Manage notification rules',
            ],
            'notifications.delete' => [
                'display_name_th' => 'ลบการแจ้งเตือน',
                'display_name_en' => 'Delete notifications',
            ],
        ];

        if (isset($customLabels[$permissionName])) {
            return [
                'display_name_th' => $customLabels[$permissionName]['display_name_th'],
                'display_name_en' => $customLabels[$permissionName]['display_name_en'] ?? null,
                'group' => $groupKey,
            ];
        }

        return [
            'display_name_th' => $this->defaultPermissionLabelTh($permissionName),
            'display_name_en' => $this->defaultPermissionLabelEn($permissionName),
            'group' => $groupKey,
        ];
    }

    private function defaultPermissionLabelTh(string $permissionName): string
    {
        [$module, $action] = array_pad(explode('.', $permissionName, 2), 2, null);

        $moduleLabels = [
            'system' => 'ระบบ',
            'dashboard' => 'แดชบอร์ดผู้ดูแลระบบ',
            'spa-dashboard' => 'แดชบอร์ดผู้ใช้งาน',
            'executive-dashboard' => 'แดชบอร์ดผู้บริหาร',
            'executive-reports' => 'รายงานผู้บริหาร',

            'users' => 'ผู้ใช้',
            'roles' => 'บทบาท',
            'permissions' => 'สิทธิ์',

            'departments' => 'แผนกวิชา',
            'programs' => 'สาขาวิชา',
            'groups' => 'กลุ่มเรียน',
            'academic-years' => 'ปีการศึกษา',

            'teachers' => 'ครู',
            'students' => 'นักเรียน',
            'guardians' => 'ผู้ปกครอง',
            'executives' => 'ผู้บริหาร',
            'executive-divisions' => 'ฝ่ายบริหาร',
            'executive-positions' => 'ตำแหน่งผู้บริหาร',

            'subjects' => 'รายวิชา',
            'schedules' => 'ตารางสอน',
            'class-schedules' => 'ตารางสอน',
            'enrollments' => 'การลงทะเบียนเรียน',

            'attendance' => 'การเช็คชื่อ',
            'teacher-attendance' => 'การเช็คชื่อของครู',
            'morning-assembly' => 'เช็คชื่อหน้าเสาธง',
            'teacher-enrollments' => 'การลงทะเบียนเรียนของครู',
            'teacher-class-schedules' => 'ตารางสอนของครู',

            'advisor-attendance' => 'รายงานเช็คชื่อที่ปรึกษา',
            'advisor-students' => 'นักเรียนที่ปรึกษา',
            'advisor-guardians' => 'ผู้ปกครองนักเรียนที่ปรึกษา',
            'advisor-enrollments' => 'ลงทะเบียนนักเรียนที่ปรึกษา',

            'guardian-attendance' => 'การเข้าเรียนของบุตรหลาน',

            'teaching-supervision' => 'นิเทศการสอน',

            'notifications' => 'การแจ้งเตือน',
        ];

        $actionLabels = [
            'manage' => 'จัดการ',
            'view' => 'ดูข้อมูล',
            'view-all' => 'ดูข้อมูลทั้งหมด',
            'create' => 'เพิ่มข้อมูล',
            'edit' => 'แก้ไขข้อมูล',
            'delete' => 'ลบข้อมูล',
            'assign-role' => 'กำหนดบทบาท',
            'reset-password' => 'รีเซ็ตรหัสผ่าน',
            'import' => 'นำเข้าข้อมูล',
            'export' => 'ส่งออกข้อมูล',
            'report' => 'ดูรายงาน',
            'lock' => 'ล็อกข้อมูล',
            'reopen' => 'เปิดให้แก้ไขอีกครั้ง',
            'check' => 'เช็คชื่อ',
            'submit' => 'ส่งผล',
            'settings' => 'ตั้งค่า',
            'drop' => 'ถอนรายวิชา',
            'restore' => 'กู้คืน',
            'send' => 'ส่ง',
            'schedule' => 'ตั้งเวลา',
            'manage-types' => 'จัดการประเภท',
            'manage-rules' => 'จัดการกฎ',
            'edit-own' => 'แก้ไขข้อมูลของตนเอง',
            'view-own-result' => 'ดูผลของตนเอง',
            'view-assigned' => 'ดูงานที่ได้รับมอบหมาย',
            'evaluate' => 'ประเมิน',
            'approve-team-result' => 'รับรองผลของชุด',
            'manage-cycles' => 'จัดการรอบ',
            'manage-forms' => 'จัดการแบบประเมิน',
            'manage-teams' => 'จัดการชุดกรรมการ',
            'manage-assignments' => 'จัดสรรครู',
            'track' => 'ติดตามสถานะ',
            'return-submission' => 'ส่งกลับให้แก้ไข',
            'release-results' => 'เผยแพร่ผล',
            'view-reports' => 'ดูรายงาน',
        ];

        $moduleLabel = $moduleLabels[$module] ?? $module;
        $actionLabel = $actionLabels[$action] ?? $action;

        return trim("{$actionLabel} {$moduleLabel}");
    }

    private function defaultPermissionLabelEn(string $permissionName): ?string
    {
        [$module, $action] = array_pad(explode('.', $permissionName, 2), 2, null);

        if (!$module || !$action) {
            return null;
        }

        $moduleLabel = str_replace('-', ' ', $module);
        $actionLabel = str_replace('-', ' ', $action);

        return ucwords("{$actionLabel} {$moduleLabel}");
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