<?php

namespace App\Imports;

use App\Models\Student;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Maatwebsite\Excel\Concerns\ToCollection;
use PhpOffice\PhpSpreadsheet\Shared\Date;

class TeacherStudentsImport implements ToCollection
{
    protected int $studentGroupId;
    protected array $errors = [];
    protected int $successCount = 0;

    public function __construct(int $studentGroupId)
    {
        $this->studentGroupId = $studentGroupId;
    }

    public function collection(Collection $rows)
    {
        // row 1 = header
        $rows->shift();

        foreach ($rows as $index => $row) {
            $rowNumber = $index + 2;

            $data = [
                'student_group_id' => $this->studentGroupId,
                'student_code' => $this->cleanText($row[0] ?? null),
                'prefix' => $this->cleanText($row[1] ?? null),
                'first_name' => $this->cleanText($row[2] ?? null),
                'last_name' => $this->cleanText($row[3] ?? null),
                'citizen_id' => $this->cleanText($row[4] ?? null),
                'gender' => $this->cleanText($row[5] ?? null),
                'birth_date' => $this->formatDate($row[6] ?? null),
                'phone' => $this->cleanText($row[7] ?? null),
                'email' => $this->cleanText($row[8] ?? null),
                'address' => $this->cleanText($row[9] ?? null),
                'description' => $this->cleanText($row[10] ?? null),
                'status' => 'studying',
                'is_active' => true,
            ];

            if (!$data['student_code'] && !$data['first_name'] && !$data['last_name']) {
                continue;
            }

            $validator = Validator::make($data, [
                'student_code' => [
                    'required',
                    'string',
                    'max:50',
                    Rule::unique('students', 'student_code'),
                ],
                'prefix' => ['required', 'string', 'max:50'],
                'first_name' => ['required', 'string', 'max:100'],
                'last_name' => ['required', 'string', 'max:100'],
                'citizen_id' => [
                    'nullable',
                    'string',
                    'size:13',
                    Rule::unique('students', 'citizen_id'),
                ],
                'gender' => ['nullable', Rule::in(['male', 'female', 'other'])],
                'birth_date' => ['nullable', 'date'],
                'phone' => ['nullable', 'string', 'max:30'],
                'email' => ['nullable', 'email', 'max:255'],
            ]);

            if ($validator->fails()) {
                foreach ($validator->errors()->all() as $message) {
                    $this->errors[] = "แถวที่ {$rowNumber}: {$message}";
                }

                continue;
            }

            Student::create($data);

            $this->successCount++;
        }
    }

    private function cleanText($value): ?string
    {
        if ($value === null) {
            return null;
        }

        $value = trim((string) $value);

        return $value === '' ? null : $value;
    }

    private function formatDate($value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (is_numeric($value)) {
            return Date::excelToDateTimeObject($value)->format('Y-m-d');
        }

        return trim((string) $value);
    }

    public function getErrors(): array
    {
        return $this->errors;
    }

    public function getSuccessCount(): int
    {
        return $this->successCount;
    }
}
