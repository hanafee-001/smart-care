<?php

namespace App\Http\Requests\TeachingSupervision;

use Illuminate\Foundation\Http\FormRequest;

class SaveTeachingSupervisionEvaluationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('teaching-supervision.evaluate') ?? false;
    }

    public function rules(): array
    {
        $minScore = (int) config('smartcare.teaching_supervision.score.min', 1);
        $maxScore = (int) config('smartcare.teaching_supervision.score.max', 5);

        return [
            'scores' => ['required', 'array'],
            'scores.*.form_item_id' => [
                'required',
                'integer',
                'distinct',
                'exists:teaching_supervision_form_items,id',
            ],
            'scores.*.score' => [
                'nullable',
                'integer',
                "between:{$minScore},{$maxScore}",
            ],
            'scores.*.note' => ['nullable', 'string', 'max:2000'],
            'suggestion' => ['nullable', 'string', 'max:5000'],
        ];
    }

    public function messages(): array
    {
        return [
            'scores.required' => 'ไม่พบข้อมูลคะแนนประเมิน',
            'scores.array' => 'รูปแบบข้อมูลคะแนนประเมินไม่ถูกต้อง',
            'scores.*.form_item_id.required' => 'ไม่พบรายการประเมิน',
            'scores.*.form_item_id.distinct' => 'พบรายการประเมินซ้ำกัน',
            'scores.*.form_item_id.exists' => 'ไม่พบรายการประเมินที่เลือก',
            'scores.*.score.integer' => 'คะแนนต้องเป็นจำนวนเต็ม',
            'scores.*.score.between' => 'คะแนนอยู่นอกช่วงที่กำหนด',
            'scores.*.note.max' => 'ข้อความประกอบแต่ละข้อต้องไม่เกิน 2,000 ตัวอักษร',
            'suggestion.max' => 'ข้อเสนอแนะต้องไม่เกิน 5,000 ตัวอักษร',
        ];
    }
}
