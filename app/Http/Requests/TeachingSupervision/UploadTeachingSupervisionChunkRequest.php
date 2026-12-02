<?php

namespace App\Http\Requests\TeachingSupervision;

use Illuminate\Foundation\Http\FormRequest;

class UploadTeachingSupervisionChunkRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        $chunkSizeMb = max(
            1,
            (int) config('smartcare.teaching_supervision.video.chunk_size_mb', 5)
        );

        return [
            'chunk' => [
                'required',
                'file',
                'max:' . (($chunkSizeMb + 1) * 1024),
            ],
            'checksum' => ['nullable', 'regex:/^[a-f0-9]{64}$/i'],
        ];
    }

    public function messages(): array
    {
        return [
            'chunk.required' => 'ไม่พบข้อมูลส่วนย่อยของไฟล์',
            'chunk.file' => 'ข้อมูลส่วนย่อยของไฟล์ไม่ถูกต้อง',
            'chunk.max' => 'ข้อมูลส่วนย่อยมีขนาดเกินค่าที่ระบบกำหนด',
            'checksum.regex' => 'Checksum ของส่วนย่อยไม่ถูกต้อง',
        ];
    }
}
