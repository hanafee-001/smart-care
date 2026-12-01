<?php

namespace App\Support\Robot;

final class DataSourceCatalog
{
    public static function all(): array
    {
        return [
            'departments' => ['name'=>'แผนกวิชา','access'=>'public','mode'=>'live','fields'=>['รหัส','ชื่อแผนก'],'scope'=>'ข้อมูลที่เปิดใช้งาน'],
            'programs' => ['name'=>'สาขาวิชา','access'=>'public','mode'=>'live','fields'=>['รหัส','ชื่อสาขา'],'scope'=>'ข้อมูลที่เปิดใช้งาน'],
            'subjects' => ['name'=>'รายวิชา','access'=>'public','mode'=>'live','fields'=>['รหัส','ชื่อวิชา'],'scope'=>'ข้อมูลที่เปิดใช้งาน'],
            'teacher_schedule' => ['name'=>'ตารางสอน','access'=>'restricted','mode'=>'live','fields'=>['วิชา','คาบ','เวลา','ห้องเรียน'],'scope'=>'ผู้ยืนยันตัวตนและได้รับสิทธิ์ตามนโยบาย'],
            'assembly' => ['name'=>'การเข้าแถว','access'=>'restricted','mode'=>'live','fields'=>['จำนวนครั้งแยกตามสถานะ'],'scope'=>'นักเรียนเฉพาะตนเอง / ครูที่ปรึกษาเฉพาะกลุ่ม'],
            'attendance' => ['name'=>'การเข้าเรียน','access'=>'restricted','mode'=>'live','fields'=>['จำนวนคาบ','สถานะ','รายวิชา'],'scope'=>'นักเรียนเฉพาะตนเอง / ครูที่ปรึกษาเฉพาะกลุ่ม'],
            'attendance_risk' => ['name'=>'นักเรียนที่ควรติดตาม','access'=>'restricted','mode'=>'analytics','fields'=>['จำนวนผู้ควรติดตาม','สรุปตามกลุ่มหรือแผนก'],'scope'=>'ครูที่ปรึกษาเฉพาะกลุ่ม / ผู้บริหารตามสิทธิ์'],
        ];
    }
}
