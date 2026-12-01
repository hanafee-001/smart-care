<?php

return [
    // ไม่เปลี่ยนให้เป็นชื่อฐานออนไลน์เด็ดขาด
    'allowed_database' => 'smart_care_robot_db',

    // ค่าเริ่มต้น false; เปิดเฉพาะใน .env ของโปรเจกต์สำเนา
    'enabled' => filter_var(env('SMARTCARE_ROBOT_PREPARE_ENABLED', false), FILTER_VALIDATE_BOOLEAN),

    // ชื่อจริงเป็นข้อมูลส่วนบุคคล เปิดได้เฉพาะเมื่อได้รับอนุญาตและเข้าถึงแบบจำกัดสิทธิ์
    'teacher_names_approved' => filter_var(env('SMARTCARE_ROBOT_TEACHER_NAMES_APPROVED', false), FILTER_VALIDATE_BOOLEAN),
    'student_names_approved' => filter_var(env('SMARTCARE_ROBOT_STUDENT_NAMES_APPROVED', false), FILTER_VALIDATE_BOOLEAN),

    // ต้องได้รับอนุญาตนำชื่อจริงบุคลากร/นักเรียน/ผู้ปกครองมาใช้ใน Demo ที่จำกัดสิทธิ์
    'personal_names_approved' => filter_var(env('SMARTCARE_ROBOT_PERSONAL_NAMES_APPROVED', false), FILTER_VALIDATE_BOOLEAN),
];
