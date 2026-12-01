<?php

return [
    'attendance' => [
        /*
        |--------------------------------------------------------------------------
        | โหมดผ่อนผันชั่วคราวสำหรับช่วงเริ่มใช้งานระบบ
        |--------------------------------------------------------------------------
        | true  = ครูแก้ไขรายการย้อนหลังได้ แม้พ้นกำหนดหรือมีสถานะ locked
        | false = ใช้กฎเดิม editable_days_after_submit
        |
        | Backend ยังคงตรวจภาคเรียน ตารางสอน วันหยุด สิทธิ์ และห้ามวันอนาคต
        */
        'temporary_full_backdate_enabled' => env(
            'ATTENDANCE_TEMPORARY_FULL_BACKDATE',
            false
        ),

        'editable_days_after_submit' => env('ATTENDANCE_EDITABLE_DAYS_AFTER_SUBMIT', 2),

        /*
        | เกณฑ์แจ้งเตือนขาดเรียนสะสม คั่นด้วย comma เช่น 3,5 หรือ 5
        */
        'absence_warning_thresholds' => env(
            'ATTENDANCE_ABSENCE_WARNING_THRESHOLDS',
            '3,5'
        ),

        /*
        |--------------------------------------------------------------------------
        | จำนวนสัปดาห์สำหรับรายงานการเข้าเรียน
        |--------------------------------------------------------------------------
        | key = education_levels.id
        | 1 = ปวช. → 17 สัปดาห์
        | 2 = ปวส. → 15 สัปดาห์
        */
        'report_weeks_by_education_level' => [
            1 => 17,
            2 => 15,
        ],

        'default_report_weeks' => 17,

        /*
        |--------------------------------------------------------------------------
        | สถานะการเข้าเรียน / ตัวคูณ / สัญลักษณ์รายงาน
        |--------------------------------------------------------------------------
        | credit_multiplier = ตัวคูณจำนวนคาบที่ถือว่าได้เข้าเรียนในรายงานเวลาเรียน
        | absence_weight    = น้ำหนักสำหรับวิเคราะห์ความเสี่ยง/การขาดเรียน
        | report_symbol     = รหัสสัญลักษณ์ให้ Frontend นำไป map เป็น lucide-react/icon/text
        |
        | หมายเหตุ:
        | - สาย นับจำนวนคาบเต็มเหมือน มา แต่แสดงด้วยสีของสถานะสาย
        | - ลากิจ/ลาป่วย ได้ 50% ของจำนวนคาบ
        | - ขาด ได้ 0 คาบ
        */
        'statuses' => [
            'present' => [
                'label' => 'มา',
                'short_label' => 'มา',
                'summary_label' => 'มา',
                'report_symbol' => 'check',
                'credit_multiplier' => 1.0,
                'absence_weight' => 0.0,
            ],

            'late' => [
                'label' => 'สาย',
                'short_label' => 'สาย',
                'summary_label' => 'สาย',
                'report_symbol' => 'check',
                'credit_multiplier' => 1.0,
                'absence_weight' => 0.25,
            ],

            'personal_leave' => [
                'label' => 'ลากิจ',
                'short_label' => 'กิจ',
                'summary_label' => 'กิจ',
                'report_symbol' => 'personal_leave',
                'credit_multiplier' => 0.5,
                'absence_weight' => 0.5,
            ],

            'sick_leave' => [
                'label' => 'ลาป่วย',
                'short_label' => 'ป่วย',
                'summary_label' => 'ป่วย',
                'report_symbol' => 'sick_leave',
                'credit_multiplier' => 0.5,
                'absence_weight' => 0.5,
            ],

            'absent' => [
                'label' => 'ขาด',
                'short_label' => 'ขาด',
                'summary_label' => 'ขาด',
                'report_symbol' => 'x',
                'credit_multiplier' => 0.0,
                'absence_weight' => 1.0,
            ],
        ],

        'none_status' => [
            'label' => 'ยังไม่เช็ค',
            'short_label' => '-',
            'summary_label' => 'ยังไม่เช็ค',
            'report_symbol' => 'minus',
        ],
    ],


    'morning_assembly' => [
        /*
        | true  = ครูที่ปรึกษาแก้ไขรายการย้อนหลังได้ แม้มีสถานะ locked
        | false = ใช้กฎล็อกเดิม
        |
        | ยังคงห้ามวันอนาคต วันหยุด วันที่นอกภาคเรียน และกลุ่มที่ได้รับยกเว้น
        */
        'temporary_full_backdate_enabled' => env(
            'MORNING_ASSEMBLY_TEMPORARY_FULL_BACKDATE',
            false
        ),
    ],


    'teaching_supervision' => [
        'storage' => [
            'disk' => env('SUPERVISION_PRIVATE_DISK', 'local'),
            'base_path' => 'teaching-supervision',
        ],

        'video' => [
            'source_type_default' => 'upload',
            'max_duration_seconds' => 15 * 60,
            'max_size_mb' => env('SUPERVISION_VIDEO_MAX_MB', 500),
            'chunk_size_mb' => env('SUPERVISION_VIDEO_CHUNK_MB', 5),
            'temporary_expire_hours' => env(
                'SUPERVISION_UPLOAD_EXPIRE_HOURS',
                24
            ),
            'allowed_mime_types' => [
                'video/mp4',
                'video/quicktime',
            ],
        ],
        'lesson_plan' => [
            'max_size_mb' => 10,
            'allowed_mime_types' => [
                'application/pdf',
            ],
        ],

        'score' => [
            'min' => 1,
            'max' => 5,
        ],

        'cycle_statuses' => [
            'draft' => [
                'label' => 'ร่าง',
            ],
            'submission_open' => [
                'label' => 'เปิดรับข้อมูล',
            ],
            'evaluation_open' => [
                'label' => 'อยู่ระหว่างประเมิน',
            ],
            'completed' => [
                'label' => 'ประเมินเสร็จแล้ว',
            ],
            'closed' => [
                'label' => 'ปิดรอบ',
            ],
        ],

        'assignment_statuses' => [
            'assigned' => [
                'label' => 'จัดสรรแล้ว',
            ],
            'cancelled' => [
                'label' => 'ยกเลิก',
            ],
        ],

        'submission_statuses' => [
            'draft' => [
                'label' => 'ร่าง',
            ],
            'submitted' => [
                'label' => 'ส่งแล้ว',
            ],
            'returned' => [
                'label' => 'ส่งกลับให้แก้ไข',
            ],
            'in_review' => [
                'label' => 'อยู่ระหว่างประเมิน',
            ],
            'evaluated' => [
                'label' => 'ประเมินครบแล้ว',
            ],
            'approved' => [
                'label' => 'รับรองผลแล้ว',
            ],
            'released' => [
                'label' => 'เผยแพร่ผลแล้ว',
            ],
        ],

        'evaluation_statuses' => [
            'pending' => [
                'label' => 'ยังไม่เริ่ม',
            ],
            'draft' => [
                'label' => 'บันทึกร่าง',
            ],
            'submitted' => [
                'label' => 'ส่งแล้ว',
            ],
            'cancelled' => [
                'label' => 'ยกเว้นการประเมิน',
            ],
        ],

        'team_member_roles' => [
            'chair' => [
                'label' => 'ประธานกรรมการ',
                'can_evaluate' => true,
                'can_track_team' => true,
                'can_approve_result' => true,
            ],
            'member' => [
                'label' => 'กรรมการ',
                'can_evaluate' => true,
                'can_track_team' => false,
                'can_approve_result' => false,
            ],
            'secretary' => [
                'label' => 'กรรมการและเลขานุการ',
                'can_evaluate' => false,
                'can_track_team' => true,
                'can_approve_result' => false,
            ],
        ],
    ],



    'subjects' => [
        /*
        |--------------------------------------------------------------------------
        | โครงสร้างรหัสรายวิชา หลักสูตร พ.ศ. 2567
        |--------------------------------------------------------------------------
        | - ตัวเลขหลักแรก: 2 = ปวช. / 3 = ปวส.
        | - หลักที่ 2-3: ประเภทวิชา
        | - หลักที่ 4-5: สาขาวิชา/กลุ่มวิชา
        | - ตัวเลขหลังขีด: กลุ่มรายวิชาและลำดับรายวิชา
        |
        | department_code_by_subject_prefix ใช้กำหนด “แผนกผู้ดูแลข้อมูล
        | ชั่วคราว” เท่านั้น ไม่ได้จำกัดสิทธิ์การนำรายวิชาไปใช้
        */
        'education_levels' => [
            '2' => [
                'id' => 1,
                'label' => 'ปวช.',
            ],
            '3' => [
                'id' => 2,
                'label' => 'ปวส.',
            ],
        ],

        'vocational_categories' => [
            '00' => 'วิชาเรียนร่วม',
            '02' => 'ประเภทวิชาบริหารธุรกิจ',
            '04' => 'ประเภทวิชาคหกรรม',
            '15' => 'ประเภทวิชาอุตสาหกรรมอาหาร',
            '18' => 'ประเภทวิชาอุตสาหกรรมแฟชั่นและสิ่งทอ',
            '19' => 'ประเภทวิชาอุตสาหกรรมดิจิทัลและเทคโนโลยีสารสนเทศ',
        ],

        'curriculum_sections' => [
            'core_competency' => 'หมวดวิชาสมรรถนะแกนกลาง',
            'vocational_adjustment' => 'รายวิชาปรับพื้นฐานวิชาชีพ',
            'vocational_foundation' => 'กลุ่มสมรรถนะวิชาชีพพื้นฐาน',
            'vocational_specific' => 'กลุ่มสมรรถนะวิชาชีพเฉพาะ',
            'vocational_elective' => 'กลุ่มสมรรถนะวิชาชีพเลือก',
            'extracurricular_activity' => 'กิจกรรมเสริมหลักสูตร',
        ],

        'department_code_by_subject_prefix' => [
            '0000' => '100',
            '0001' => '100',

            '0200' => '203',
            '0201' => '201',
            '0202' => '202',
            '0204' => '204',
            '0211' => '204',
            '0212' => '212',
            '0215' => '203',
            '0216' => '203',

            '0400' => '404',
            '0406' => '404',

            '1500' => '407',
            '1504' => '407',

            '1800' => '412',
            '1802' => '412',
            '1804' => '412',

            '1905' => '910',
            '1906' => '910',
            '1910' => '910',
        ],

        'fallback_department_code' => '100',
    ],

    'thai_date' => [
        /*
        |--------------------------------------------------------------------------
        | ค่ากลางวัน / เดือน ภาษาไทย
        |--------------------------------------------------------------------------
        | ใช้ร่วมกันใน Backend ผ่าน App\Support\ThaiDate
        */
        'days_short' => [
            1 => 'จ.',
            2 => 'อ.',
            3 => 'พ.',
            4 => 'พฤ.',
            5 => 'ศ.',
            6 => 'ส.',
            7 => 'อา.',
        ],

        'days_full_by_english' => [
            'Sunday' => 'วันอาทิตย์',
            'Monday' => 'วันจันทร์',
            'Tuesday' => 'วันอังคาร',
            'Wednesday' => 'วันพุธ',
            'Thursday' => 'วันพฤหัสบดี',
            'Friday' => 'วันศุกร์',
            'Saturday' => 'วันเสาร์',
        ],

        'months_full' => [
            1 => 'มกราคม',
            2 => 'กุมภาพันธ์',
            3 => 'มีนาคม',
            4 => 'เมษายน',
            5 => 'พฤษภาคม',
            6 => 'มิถุนายน',
            7 => 'กรกฎาคม',
            8 => 'สิงหาคม',
            9 => 'กันยายน',
            10 => 'ตุลาคม',
            11 => 'พฤศจิกายน',
            12 => 'ธันวาคม',
        ],

        'months_short' => [
            1 => 'ม.ค.',
            2 => 'ก.พ.',
            3 => 'มี.ค.',
            4 => 'เม.ย.',
            5 => 'พ.ค.',
            6 => 'มิ.ย.',
            7 => 'ก.ค.',
            8 => 'ส.ค.',
            9 => 'ก.ย.',
            10 => 'ต.ค.',
            11 => 'พ.ย.',
            12 => 'ธ.ค.',
        ],
    ],
];