<?php

namespace App\Services\Dashboard;

class DashboardScopeService
{
    public function resolve($user): array
    {
        /*
     |--------------------------------------------------------------------------
     | User SPA Dashboard priority
     |--------------------------------------------------------------------------
     | หน้า /dashboard เป็น Dashboard ฝั่งผู้ใช้งานประจำวัน
     | ถ้า user มีหลาย role เช่น admin + teacher ให้ถือว่า teacher เป็นบทบาทหลัก
     | ส่วน admin/programmer ให้ไปใช้ /admin/dashboard เป็นหลัก
     */

        if ($user->hasRole('teacher') && $user->teacher) {
            return [
                'dashboard_type' => 'teacher',
                'scope' => 'teacher',
                'mode' => 'teacher_operation',
                'teacher_id' => $user->teacher->id,
            ];
        }

        if ($user->hasRole('executive')) {
            $executive = $user->executive;
            $positionLevel = $executive?->position?->level;
            $division = $executive?->division;

            $isDirector = $positionLevel === 'director';

            $isStudentAffairs = $division
                && str_contains($division->name_th, 'กิจการนักเรียน');

            return [
                'dashboard_type' => 'executive',
                'scope' => $isDirector || $isStudentAffairs ? 'all' : 'division',
                'mode' => $isStudentAffairs
                    ? 'student_affairs_operation'
                    : ($isDirector ? 'director_overview' : 'division_overview'),
                'division_id' => $division?->id,
                'division_name' => $division?->name_th,
                'position_level' => $positionLevel,
            ];
        }

        if ($user->hasRole('parent')) {
            return [
                'dashboard_type' => 'parent',
                'scope' => 'children',
                'mode' => 'parent_view',
            ];
        }

        /*
        | admin/programmer ที่ไม่มี role ผู้ใช้งานอื่น
        | ยังส่งเป็น executive เพื่อให้มีภาพรวมใน /dashboard ได้
        | แต่กรณี admin + teacher จะไม่มาถึงจุดนี้แล้ว
        */
        if ($user->hasAnyRole(['programmer', 'admin'])) {
            return [
                'dashboard_type' => 'executive',
                'scope' => 'all',
                'mode' => 'admin_overview',
                'division_id' => null,
                'division_name' => null,
                'position_level' => null,
            ];
        }

        return [
            'dashboard_type' => 'empty',
            'scope' => 'none',
            'mode' => 'none',
        ];
    }
}
