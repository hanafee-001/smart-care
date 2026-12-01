<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Models\Student;
use App\Models\StudentGroup;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Cell\DataValidation;

class TeacherStudentImportController extends Controller
{
    public function template(Request $request)
    {
        $teacher = $request->user()->teacher;

        abort_unless($teacher, 403);

        $validated = $request->validate([
            'student_group_id' => ['required', 'exists:student_groups,id'],
        ]);

        $studentGroupId = (int) $validated['student_group_id'];

        $this->authorizeAdvisorGroup($teacher, $studentGroupId);

        $group = StudentGroup::query()
            ->with([
                'department:id,name_th,short_name_th',
                'program:id,name_th,short_name_th',
                'educationLevel:id,name_th,short_name_th',
                'entryAcademicYear:id,name_th',
                'advisors:id,prefix,first_name,last_name',
            ])
            ->findOrFail($studentGroupId);

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setShowGridlines(false);

        $sheet->setTitle('Students Import');

        $lastColumn = 'K';

        // เตรียมกรอบไว้ให้ครูกรอก 25 แถวเท่านั้น
        // ไม่ได้จำกัดจำนวนแถวตอน import
        $exampleRow = 5;
        $dataStartRow = 6;
        $dataRowCount = 25;
        $dataEndRow = $dataStartRow + $dataRowCount - 1;

        $title = $this->makeTemplateTitle($group);

        $headers = [
            'citizen_id',
            'student_code',
            'prefix',
            'first_name',
            'last_name',
            'gender',
            'birth_date',
            'phone',
            'email',
            'address',
            'description',
        ];

        $thaiHeaders = [
            'เลขบัตรประชาชน',
            'รหัสนักศึกษา *',
            'คำนำหน้า *',
            'ชื่อ *',
            'นามสกุล *',
            'เพศ',
            'วันเกิด',
            'เบอร์โทร',
            'อีเมล',
            'ที่อยู่',
            'หมายเหตุ',
        ];

        $sheet->mergeCells("A1:{$lastColumn}1");
        $sheet->setCellValue('A1', $title);

        $sheet->mergeCells("A2:{$lastColumn}2");
        $sheet->setCellValue(
            'A2',
            'หมายเหตุ: แถวที่ 1-4 เป็นหัวเอกสาร/หัวตาราง | แถวที่ 5 เป็นข้อมูลตัวอย่าง ระบบจะข้ามให้อัตโนมัติ | เริ่มกรอกข้อมูลจริงตั้งแต่แถวที่ 6 | หากพบข้อผิดพลาดแม้ 1 แถว ระบบจะไม่บันทึกทั้งไฟล์ | กรอกเกิน 25 แถวได้ตามปกติ'
        );

        foreach ($headers as $index => $header) {
            $column = chr(65 + $index);
            $sheet->setCellValue("{$column}3", $header);
        }

        foreach ($thaiHeaders as $index => $header) {
            $column = chr(65 + $index);
            $sheet->setCellValue("{$column}4", $header);
        }

        // บังคับฟิลด์ตัวเลขที่อาจมี 0 นำหน้าให้เป็น text
        foreach (['A', 'B', 'H'] as $column) {
            $sheet->getStyle("{$column}{$dataStartRow}:{$column}{$dataEndRow}")
                ->getNumberFormat()
                ->setFormatCode('@');
        }

        for ($row = $dataStartRow; $row <= $dataEndRow; $row++) {
            $sheet->setCellValueExplicit("A{$row}", '', DataType::TYPE_STRING); // citizen_id
            $sheet->setCellValueExplicit("B{$row}", '', DataType::TYPE_STRING); // student_code
            $sheet->setCellValueExplicit("H{$row}", '', DataType::TYPE_STRING); // phone
        }

        // ข้อมูลตัวอย่าง
        $sampleData = [
            '1234567890123',
            '672199999',
            'นาย',
            'สมชาย',
            'ตัวอย่าง',
            'ชาย',
            '01/01/2550',
            '0812345678',
            'sample@example.com',
            'ที่อยู่ตัวอย่าง',
            'แถวตัวอย่าง ระบบจะข้ามให้อัตโนมัติ',
        ];

        foreach ($sampleData as $index => $value) {
            $column = chr(65 + $index);

            if (in_array($column, ['A', 'B', 'H'], true)) {
                $sheet->setCellValueExplicit(
                    "{$column}{$exampleRow}",
                    $value,
                    DataType::TYPE_STRING
                );
            } else {
                $sheet->setCellValue("{$column}{$exampleRow}", $value);
            }
        }

        $sheet->getStyle("A{$exampleRow}:{$lastColumn}{$exampleRow}")->applyFromArray([
            'font' => [
                'italic' => true,
                'color' => ['rgb' => '64748B'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => 'F8FAFC'],
            ],
        ]);

        $sheet->getStyle("A1:{$lastColumn}1")->applyFromArray([
            'font' => [
                'bold' => true,
                'size' => 14,
                'color' => ['rgb' => '111827'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ]);

        $sheet->getStyle("A2:{$lastColumn}2")->applyFromArray([
            'font' => [
                'italic' => true,
                'size' => 10,
                'color' => ['rgb' => '64748B'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
                'wrapText' => true,
            ],
        ]);

        $sheet->getStyle("A3:{$lastColumn}3")->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['rgb' => 'FFFFFF'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => '4F46E5'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ]);

        $sheet->getStyle("A4:{$lastColumn}4")->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['rgb' => '334155'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => 'EDE9FE'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ]);

        $sheet->getStyle("A1:{$lastColumn}4")->applyFromArray([
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                    'color' => ['rgb' => 'CBD5E1'],
                ],
            ],
        ]);

        // ตีเส้นกรอบให้พื้นที่ข้อมูล 25 แถว เพื่อให้แบบฟอร์มดูเป็นระเบียบ
        $sheet->getStyle("A{$exampleRow}:{$lastColumn}{$dataEndRow}")->applyFromArray([
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                    'color' => ['rgb' => '000000'],
                ],
            ],
            'alignment' => [
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ]);

        // เส้นขอบหัวตาราง
        $sheet->getStyle("A3:{$lastColumn}4")->applyFromArray([
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                    'color' => ['rgb' => '000000'],
                ],
            ],
        ]);

        $sheet->getRowDimension(1)->setRowHeight(30);
        $sheet->getRowDimension(2)->setRowHeight(38);
        $sheet->getRowDimension(3)->setRowHeight(24);
        $sheet->getRowDimension(4)->setRowHeight(26);

        for ($row = $dataStartRow; $row <= $dataEndRow; $row++) {
            $sheet->getRowDimension($row)->setRowHeight(22);
        }

        foreach (range('A', $lastColumn) as $column) {
            $sheet->getColumnDimension($column)->setAutoSize(true);
        }

        $sheet->getColumnDimension('A')->setWidth(18); // citizen_id
        $sheet->getColumnDimension('B')->setWidth(18); // student_code
        $sheet->getColumnDimension('C')->setWidth(12); // prefix
        $sheet->getColumnDimension('D')->setWidth(18); // first_name
        $sheet->getColumnDimension('E')->setWidth(18); // last_name
        $sheet->getColumnDimension('F')->setWidth(12); // gender
        $sheet->getColumnDimension('G')->setWidth(15); // birth_date
        $sheet->getColumnDimension('H')->setWidth(15); // phone
        $sheet->getColumnDimension('I')->setWidth(28); // email
        $sheet->getColumnDimension('J')->setWidth(38); // address
        $sheet->getColumnDimension('K')->setWidth(28); // description

        for ($row = $dataStartRow; $row <= $dataEndRow; $row++) {
            $validation = $sheet->getCell("F{$row}")->getDataValidation();

            $validation->setType(DataValidation::TYPE_LIST);
            $validation->setErrorStyle(DataValidation::STYLE_STOP);
            $validation->setAllowBlank(true);
            $validation->setShowInputMessage(true);
            $validation->setShowErrorMessage(true);
            $validation->setShowDropDown(true);
            $validation->setFormula1('"ชาย,หญิง,อื่น ๆ"');
            $validation->setPromptTitle('เลือกเพศ');
            $validation->setPrompt('เลือก ชาย, หญิง หรือ อื่น ๆ');
            $validation->setErrorTitle('ข้อมูลไม่ถูกต้อง');
            $validation->setError('กรุณาเลือกเพศจากรายการที่กำหนด');
        }

        // $sheet->freezePane('A5');

        $fileName = 'student-import-template-' . ($group->group_code ?: $studentGroupId) . '.xlsx';

        return response()->streamDownload(function () use ($spreadsheet) {
            $writer = new Xlsx($spreadsheet);
            $writer->save('php://output');
        }, $fileName, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    public function import(Request $request)
    {
        $teacher = $request->user()->teacher;

        abort_unless($teacher, 403);

        $validated = $request->validate([
            'student_group_id' => ['required', 'exists:student_groups,id'],
            'file' => ['required', 'file', 'mimes:xlsx,xls', 'max:5120'],
        ]);

        $studentGroupId = (int) $validated['student_group_id'];

        $this->authorizeAdvisorGroup($teacher, $studentGroupId);

        $spreadsheet = IOFactory::load($request->file('file')->getRealPath());
        $sheet = $spreadsheet->getActiveSheet();

        // อ่านถึงแถวสุดท้ายที่มีข้อมูลจริง ไม่ได้จำกัดที่ 25 แถว
        $highestRow = $sheet->getHighestDataRow();

        $headerRow = $this->detectHeaderRow($sheet, $highestRow);
        $startRow = $headerRow + 2;

        $rows = [];
        $errors = [];
        $seenStudentCodes = [];
        $seenCitizenIds = [];

        for ($rowNumber = $startRow; $rowNumber <= $highestRow; $rowNumber++) {
            $row = [
                'citizen_id' => $this->readCell($sheet, "A{$rowNumber}"),
                'student_code' => $this->readCell($sheet, "B{$rowNumber}"),
                'prefix' => $this->readCell($sheet, "C{$rowNumber}"),
                'first_name' => $this->readCell($sheet, "D{$rowNumber}"),
                'last_name' => $this->readCell($sheet, "E{$rowNumber}"),
                'gender' => $this->normalizeGender(
                    $this->readCell($sheet, "F{$rowNumber}")
                ),
                'birth_date' => $this->normalizeExcelDate(
                    $sheet->getCell("G{$rowNumber}")->getValue()
                ),
                'phone' => $this->readCell($sheet, "H{$rowNumber}"),
                'email' => $this->readCell($sheet, "I{$rowNumber}"),
                'address' => $this->readCell($sheet, "J{$rowNumber}"),
                'description' => $this->readCell($sheet, "K{$rowNumber}"),
                'status' => 'studying',
                'is_active' => true,
            ];

            if ($this->isEmptyImportRow($row)) {
                continue;
            }

            if ($this->isExampleImportRow($row)) {
                continue;
            }

            $validator = Validator::make($row, [
                'citizen_id' => ['nullable', 'string', 'size:13'],
                'student_code' => ['required', 'string', 'max:50'],
                'prefix' => ['required', 'string', 'max:50'],
                'first_name' => ['required', 'string', 'max:100'],
                'last_name' => ['required', 'string', 'max:100'],
                'gender' => ['nullable', Rule::in(['male', 'female', 'other'])],
                'birth_date' => ['nullable', 'date'],
                'phone' => ['nullable', 'string', 'max:30'],
                'email' => ['nullable', 'email', 'max:255'],
                'address' => ['nullable', 'string'],
                'description' => ['nullable', 'string'],
                'status' => ['required', Rule::in(['studying'])],
                'is_active' => ['required', 'boolean'],
            ], [], [
                'citizen_id' => 'เลขบัตรประชาชน',
                'student_code' => 'รหัสนักศึกษา',
                'prefix' => 'คำนำหน้า',
                'first_name' => 'ชื่อ',
                'last_name' => 'นามสกุล',
                'gender' => 'เพศ',
                'birth_date' => 'วันเกิด',
                'phone' => 'เบอร์โทร',
                'email' => 'อีเมล',
                'address' => 'ที่อยู่',
                'description' => 'หมายเหตุ',
            ]);

            if ($validator->fails()) {
                foreach ($validator->errors()->all() as $message) {
                    $errors[] = "แถวที่ {$rowNumber}: {$message}";
                }
            }

            if ($row['student_code']) {
                if (isset($seenStudentCodes[$row['student_code']])) {
                    $errors[] = "แถวที่ {$rowNumber}: รหัสนักศึกษา {$row['student_code']} ซ้ำกับแถวที่ {$seenStudentCodes[$row['student_code']]}";
                }

                $seenStudentCodes[$row['student_code']] = $rowNumber;
            }

            if ($row['citizen_id']) {
                if (isset($seenCitizenIds[$row['citizen_id']])) {
                    $errors[] = "แถวที่ {$rowNumber}: เลขบัตรประชาชน {$row['citizen_id']} ซ้ำกับแถวที่ {$seenCitizenIds[$row['citizen_id']]}";
                }

                $seenCitizenIds[$row['citizen_id']] = $rowNumber;
            }

            if ($row['student_code']) {
                $existingStudent = Student::query()
                    ->where('student_code', $row['student_code'])
                    ->first();

                if (
                    $existingStudent &&
                    (int) $existingStudent->student_group_id !== $studentGroupId
                ) {
                    $errors[] = "แถวที่ {$rowNumber}: รหัสนักศึกษา {$row['student_code']} มีอยู่ในกลุ่มเรียนอื่นแล้ว";
                }
            }

            if ($row['citizen_id']) {
                $citizenOwner = Student::query()
                    ->where('citizen_id', $row['citizen_id'])
                    ->where('student_code', '!=', $row['student_code'])
                    ->first();

                if ($citizenOwner) {
                    $errors[] = "แถวที่ {$rowNumber}: เลขบัตรประชาชน {$row['citizen_id']} ถูกใช้กับนักเรียน/นักศึกษาคนอื่นแล้ว";
                }
            }

            $rows[] = $row;
        }

        if (count($rows) === 0) {
            $errors[] = 'ไม่พบข้อมูลนักเรียน/นักศึกษาในไฟล์ Excel';
        }

        if (count($errors) > 0) {
            throw ValidationException::withMessages([
                'file' => $errors,
            ]);
        }

        $createdCount = 0;
        $updatedCount = 0;

        DB::transaction(function () use (
            $rows,
            $studentGroupId,
            &$createdCount,
            &$updatedCount
        ) {
            foreach ($rows as $row) {
                $student = Student::query()
                    ->where('student_code', $row['student_code'])
                    ->first();

                $payload = [
                    'student_group_id' => $studentGroupId,
                    'citizen_id' => $row['citizen_id'] ?: null,
                    'prefix' => $row['prefix'],
                    'first_name' => $row['first_name'],
                    'last_name' => $row['last_name'],
                    'gender' => $row['gender'] ?: null,
                    'birth_date' => $row['birth_date'] ?: null,
                    'phone' => $row['phone'] ?: null,
                    'email' => $row['email'] ?: null,
                    'address' => $row['address'] ?: null,
                    'description' => $row['description'] ?: null,
                    'status' => 'studying',
                    'is_active' => true,
                ];

                if ($student) {
                    $student->update($payload);
                    $updatedCount++;
                } else {
                    Student::create(array_merge($payload, [
                        'student_code' => $row['student_code'],
                    ]));

                    $createdCount++;
                }
            }
        });

        return response()->json([
            'message' => "Import สำเร็จ เพิ่มใหม่ {$createdCount} รายการ แก้ไข {$updatedCount} รายการ",
            'created_count' => $createdCount,
            'updated_count' => $updatedCount,
            'success_count' => $createdCount + $updatedCount,
        ]);
    }

    private function makeTemplateTitle(StudentGroup $group): string
    {
        $levelName = $group->educationLevel?->short_name_th
            ?: $group->educationLevel?->name_th
            ?: '';

        $learnerWord = str_contains($levelName, 'ปวช')
            ? 'นักเรียน'
            : 'นักศึกษา';

        $groupName = $group->name_th
            ?: $group->short_name_th
            ?: $group->group_code
            ?: '-';

        $departmentName = $group->department?->name_th
            ?: $group->department?->short_name_th
            ?: '-';

        $advisorNames = $group->advisors
            ->map(function ($advisor) {
                return trim("{$advisor->prefix}{$advisor->first_name} {$advisor->last_name}");
            })
            ->filter()
            ->implode(', ');

        $advisorText = $advisorNames ?: 'นาย........................';

        return "รายชื่อ {$learnerWord} ชั้น {$groupName} แผนก{$departmentName} ครูที่ปรึกษา {$advisorText}";
    }

    private function detectHeaderRow($sheet, int $highestRow): int
    {
        $maxScanRow = min($highestRow, 10);

        for ($row = 1; $row <= $maxScanRow; $row++) {
            $cellValueA = strtolower(trim((string) $sheet->getCell("A{$row}")->getFormattedValue()));
            $cellValueB = strtolower(trim((string) $sheet->getCell("B{$row}")->getFormattedValue()));

            if ($cellValueA === 'citizen_id' && $cellValueB === 'student_code') {
                return $row;
            }
        }

        return 3;
    }

    private function readCell($sheet, string $cell): ?string
    {
        $value = trim((string) $sheet->getCell($cell)->getFormattedValue());

        return $value === '' ? null : $value;
    }

    private function isEmptyImportRow(array $row): bool
    {
        return collect($row)
            ->except(['status', 'is_active'])
            ->filter(fn($value) => $value !== null && $value !== '')
            ->isEmpty();
    }

    private function normalizeGender(?string $value): ?string
    {
        $value = trim((string) $value);

        return match ($value) {
            'male', 'ชาย', 'ช' => 'male',
            'female', 'หญิง', 'ญ' => 'female',
            'other', 'อื่น', 'อื่นๆ', 'อื่น ๆ' => 'other',
            default => $value ?: null,
        };
    }

    private function normalizeExcelDate($value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        try {
            if (is_numeric($value)) {
                $date = ExcelDate::excelToDateTimeObject($value);

                $year = (int) $date->format('Y');
                $month = (int) $date->format('m');
                $day = (int) $date->format('d');

                if ($year > 2400) {
                    $year -= 543;
                }

                return Carbon::create($year, $month, $day)->format('Y-m-d');
            }

            $value = trim((string) $value);

            if (preg_match('/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/', $value, $matches)) {
                $day = (int) $matches[1];
                $month = (int) $matches[2];
                $year = (int) $matches[3];

                if ($year > 2400) {
                    $year -= 543;
                }

                return Carbon::create($year, $month, $day)->format('Y-m-d');
            }

            $date = Carbon::parse($value);

            $year = (int) $date->format('Y');
            $month = (int) $date->format('m');
            $day = (int) $date->format('d');

            if ($year > 2400) {
                $year -= 543;
            }

            return Carbon::create($year, $month, $day)->format('Y-m-d');
        } catch (\Throwable $e) {
            return $value;
        }
    }

    private function authorizeAdvisorGroup($teacher, int $studentGroupId): void
    {
        $canAccess = $teacher->advisingGroups()
            ->where('student_groups.id', $studentGroupId)
            ->exists();

        abort_unless($canAccess, 403);
    }

    private function isExampleImportRow(array $row): bool
    {
        return ($row['citizen_id'] ?? null) === '1234567890123'
            && ($row['student_code'] ?? null) === '672199999';
    }
}
