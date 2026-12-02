<?php

namespace App\Http\Requests\TeachingSupervision;

use Illuminate\Foundation\Http\FormRequest;

class SaveTeachingSupervisionSubmissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'class_schedule_id' => [
                'nullable',
                'integer',
                'exists:class_schedules,id',
            ],
            'lesson_unit_no' => ['nullable', 'string', 'max:50'],
            'lesson_unit_title' => ['nullable', 'string', 'max:255'],
            'learning_outcomes' => ['nullable', 'string', 'max:10000'],
            'teaching_methods' => ['nullable', 'string', 'max:5000'],
            'teaching_tools' => ['nullable', 'string', 'max:5000'],
            'additional_note' => ['nullable', 'string', 'max:5000'],
            'video_source_type' => ['nullable', 'in:upload,external_link'],
            'video_url' => [
                'nullable',
                'required_if:video_source_type,external_link',
                'url:http,https',
                'starts_with:https://',
                'max:2000',
            ],
            'video_access_confirmed' => ['nullable', 'boolean'],
            'video_duration_confirmed' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'class_schedule_id.exists' => 'ไม่พบตารางสอนที่เลือก',
            'lesson_unit_no.max' => 'หน่วยการเรียนรู้ที่ต้องไม่เกิน 50 ตัวอักษร',
            'lesson_unit_title.max' => 'ชื่อหน่วยการเรียนรู้ต้องไม่เกิน 255 ตัวอักษร',
            'learning_outcomes.max' => 'ผลลัพธ์การเรียนรู้มีความยาวเกินกำหนด',
            'teaching_methods.max' => 'เทคนิคหรือวิธีการสอนมีความยาวเกินกำหนด',
            'teaching_tools.max' => 'สื่อและเครื่องมือมีความยาวเกินกำหนด',
            'additional_note.max' => 'หมายเหตุเพิ่มเติมมีความยาวเกินกำหนด',
            'video_source_type.in' => 'รูปแบบคลิปการสอนไม่ถูกต้อง',
            'video_url.required_if' => 'กรุณาระบุลิงก์คลิปการสอน',
            'video_url.url' => 'รูปแบบลิงก์คลิปการสอนไม่ถูกต้อง',
            'video_url.starts_with' => 'ลิงก์คลิปการสอนต้องขึ้นต้นด้วย https://',
            'video_url.max' => 'ลิงก์คลิปการสอนมีความยาวเกินกำหนด',
        ];
    }
}
