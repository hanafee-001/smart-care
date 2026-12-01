<?php

namespace App\Http\Requests\TeachingSupervision;

use App\Models\TeachingSupervisionUploadSession;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class InitiateTeachingSupervisionUploadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'assignment_id' => [
                'required',
                'integer',
                'exists:teaching_supervision_assignments,id',
            ],
            'upload_type' => [
                'required',
                Rule::in([
                    TeachingSupervisionUploadSession::TYPE_LESSON_PLAN,
                    TeachingSupervisionUploadSession::TYPE_VIDEO,
                ]),
            ],
            'original_name' => ['required', 'string', 'max:255'],
            'mime_type' => ['nullable', 'string', 'max:150'],
            'total_size' => ['required', 'integer', 'min:1'],
            'checksum' => ['nullable', 'regex:/^[a-f0-9]{64}$/i'],
        ];
    }

    public function messages(): array
    {
        return [
            'assignment_id.required' => 'ไม่พบงานนิเทศที่ต้องการอัปโหลดไฟล์',
            'assignment_id.exists' => 'ไม่พบงานนิเทศที่เลือก',
            'upload_type.required' => 'กรุณาระบุประเภทไฟล์ที่อัปโหลด',
            'upload_type.in' => 'ประเภทไฟล์อัปโหลดไม่ถูกต้อง',
            'original_name.required' => 'ไม่พบชื่อไฟล์ต้นฉบับ',
            'total_size.required' => 'ไม่พบขนาดไฟล์',
            'total_size.min' => 'ไฟล์ต้องมีขนาดมากกว่า 0 ไบต์',
            'checksum.regex' => 'Checksum ต้องเป็น SHA-256 จำนวน 64 ตัวอักษร',
        ];
    }
}
