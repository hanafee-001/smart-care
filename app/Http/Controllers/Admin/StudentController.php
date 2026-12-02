<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Guardian;
use App\Models\NamePrefix;
use App\Models\Student;
use App\Models\StudentGroup;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Intervention\Image\ImageManager;
use Illuminate\Support\Str;
use Intervention\Image\Drivers\Gd\Driver;
use Intervention\Image\Encoders\JpegEncoder;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Cell\DataValidation;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class StudentController extends Controller
{
    public function __construct()
    {
        $this->middleware('role:programmer|admin');
        $this->middleware('permission:students.view')->only(['index']);
        $this->middleware('permission:students.create')->only(['store']);
        $this->middleware('permission:students.edit')->only(['update']);
        $this->middleware('permission:students.delete')->only(['destroy']);
        $this->middleware('permission:students.import')->only(['importTemplate', 'importExcel']);
    }

    public function index(Request $request)
    {
        $search = $request->input('search');
        $departmentId = $request->input('department_id');
        $groupId = $request->input('student_group_id');
        $status = $request->input('status');

        $groups = StudentGroup::query()
            ->with([
                'department:id,name_th,short_name_th',
                'educationLevel:id,name_th,short_name_th',
                'program:id,name_th,short_name_th',
                'entryAcademicYear:id,name_th',
            ])
            ->where('status', 'studying')
            ->orderBy('department_id')
            ->orderBy('education_level_id')
            ->orderBy('entry_academic_year_id')
            ->orderBy('room')
            ->get();

        $students = Student::query()
            ->with([
                'user:id,name,email',
                'studentGroup.department:id,name_th,short_name_th',
                'studentGroup.educationLevel:id,name_th,short_name_th',
                'studentGroup.program:id,name_th,short_name_th',
                'studentGroup.entryAcademicYear:id,name_th',
                'guardians.namePrefix',
            ])
            ->when($search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('student_code', 'like', "%{$search}%")
                        ->orWhere('citizen_id', 'like', "%{$search}%")
                        ->orWhere('first_name', 'like', "%{$search}%")
                        ->orWhere('last_name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->when($departmentId, function ($query, $departmentId) {
                $query->whereHas('studentGroup', function ($q) use ($departmentId) {
                    $q->where('department_id', $departmentId);
                });
            })
            ->when($groupId, function ($query, $groupId) {
                $query->where('student_group_id', $groupId);
            })
            ->when($status, function ($query, $status) {
                $query->where('status', $status);
            })
            ->orderBy('student_group_id')
            ->orderBy('student_code')
            ->paginate(25)
            ->withQueryString();

        $guardians = Guardian::query()
            ->with('namePrefix')
            ->where('is_active', true)
            ->orderBy('first_name')
            ->get();

        $namePrefixes = NamePrefix::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        return Inertia::render('Students/Index', [
            'students' => $students,
            'groups' => $groups,
            'guardians' => $guardians,
            'namePrefixes' => $namePrefixes,
            'filters' => [
                'search' => $search,
                'department_id' => $departmentId,
                'student_group_id' => $groupId,
                'status' => $status,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());

        $validated['is_active'] = $request->boolean('is_active');

        if ($request->hasFile('photo')) {
            $manager = new ImageManager(new Driver());

            // $image = $manager->read($request->file('photo'));
            $image = $manager->decode(
                $request->file('photo')->getRealPath()
            );

            $image->cover(400, 400);

            $filename = Str::uuid() . '.jpg';

            $path = 'students/photos/' . $filename;

            Storage::disk('public')->put(
                $path,
                $image->encode(new JpegEncoder(quality: 85))->toString()
            );

            $validated['photo'] = $path;
        }

        $student = Student::create($validated);

        $this->syncGuardians($student, $validated);

        return redirect()
            ->route('admin.students.index')
            ->with('success', 'เพิ่มข้อมูลนักเรียนเรียบร้อยแล้ว');
    }

    public function update(Request $request, Student $student)
    {
        $validated = $request->validate($this->rules($student));

        $validated['is_active'] = $request->boolean('is_active');

        if ($request->hasFile('photo')) {
            if ($student->photo) {
                Storage::disk('public')->delete($student->photo);
            }

            $manager = new ImageManager(new Driver());

            // $image = $manager->read($request->file('photo'));
            $image = $manager->decode(
                $request->file('photo')->getRealPath()
            );

            $image->cover(400, 400);

            $filename = Str::uuid() . '.jpg';

            $path = 'students/photos/' . $filename;

            Storage::disk('public')->put(
                $path,
                $image->encode(new JpegEncoder(quality: 85))->toString()
            );

            $validated['photo'] = $path;
        } else {
            unset($validated['photo']);
        }

        $student->update($validated);

        $this->syncGuardians($student, $validated);

        return redirect()
            ->route('admin.students.index')
            ->with('success', 'แก้ไขข้อมูลนักเรียนเรียบร้อยแล้ว');
    }

    public function destroy(Request $request, Student $student)
    {
        if ($student->photo) {
            Storage::disk('public')->delete($student->photo);
        }

        $student->delete();

        $query = collect($request->only([
            'department_id',
            'student_group_id',
            'status',
            'search',
        ]))
            ->filter(fn($value) => filled($value))
            ->all();

        return redirect()
            ->route('admin.students.index', $query)
            ->with('success', 'ลบข้อมูลนักเรียนเรียบร้อยแล้ว');
    }


    public function importTemplate(Request $request): StreamedResponse
    {
        $validated = $request->validate([
            'group_ids' => ['required', 'array', 'min:1', 'max:30'],
            'group_ids.*' => ['required', 'integer', 'exists:student_groups,id'],
        ]);

        $groupIds = collect($validated['group_ids'])
            ->map(fn($id) => (int) $id)
            ->unique()
            ->values();

        $groups = StudentGroup::query()
            ->with([
                'department:id,name_th,short_name_th',
                'program:id,name_th,short_name_th',
                'educationLevel:id,name_th,short_name_th',
                'entryAcademicYear:id,name_th',
                'advisors:id,prefix,first_name,last_name',
            ])
            ->whereIn('id', $groupIds)
            ->get()
            ->keyBy('id');

        $spreadsheet = new Spreadsheet();
        $spreadsheet->removeSheetByIndex(0);

        $readmeSheet = $spreadsheet->createSheet();
        $readmeSheet->setTitle('README');
        $this->buildStudentImportReadmeSheet($readmeSheet);

        foreach ($groupIds as $groupId) {
            $group = $groups->get($groupId);

            if (!$group) {
                continue;
            }

            $this->validateExcelSheetTitle($group->group_code);

            $sheet = $spreadsheet->createSheet();
            $sheet->setTitle($group->group_code);
            $this->buildStudentImportGroupSheet($sheet, $group);
        }

        $spreadsheet->setActiveSheetIndex(1);

        $filename = 'admin-students-import-template-' . now()->format('Ymd-His') . '.xlsx';

        return response()->streamDownload(function () use ($spreadsheet) {
            $writer = new Xlsx($spreadsheet);
            $writer->save('php://output');
        }, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    public function importExcel(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls', 'max:10240'],
        ]);

        $spreadsheet = IOFactory::load($request->file('file')->getRealPath());

        $skipSheetNames = [
            'README',
            'Example',
            'ตัวอย่าง',
        ];

        $allSheets = collect($spreadsheet->getAllSheets());

        $importSheets = $allSheets
            ->reject(fn($sheet) => in_array(trim($sheet->getTitle()), $skipSheetNames, true))
            ->values();

        if ($importSheets->count() === 0) {
            throw ValidationException::withMessages([
                'file' => ['ไม่พบ Sheet สำหรับนำเข้าข้อมูล กรุณาตั้งชื่อ Sheet เป็น group_code ของกลุ่มผู้เรียน'],
            ]);
        }

        if ($importSheets->count() > 30) {
            throw ValidationException::withMessages([
                'file' => ["ไฟล์นี้มี {$importSheets->count()} sheet เกินจำนวนสูงสุดที่ระบบรองรับ 30 sheet กรุณาแบ่งไฟล์นำเข้าเป็นหลายชุด"],
            ]);
        }

        $sheetNames = $importSheets
            ->map(fn($sheet) => trim($sheet->getTitle()))
            ->filter()
            ->values();

        $groups = StudentGroup::query()
            ->with([
                'department:id,name_th,short_name_th',
                'program:id,name_th,short_name_th',
                'educationLevel:id,name_th,short_name_th',
                'entryAcademicYear:id,name_th',
            ])
            ->whereIn('group_code', $sheetNames)
            ->get()
            ->keyBy('group_code');

        $parsedSheets = [];
        $results = [];
        $globalStudentCodes = [];
        $globalCitizenIds = [];

        foreach ($importSheets as $sheet) {
            $sheetName = trim($sheet->getTitle());
            $group = $groups->get($sheetName);

            if (!$group) {
                $parsedSheets[$sheetName] = [
                    'sheet' => $sheetName,
                    'group' => null,
                    'rows' => [],
                    'errors' => [
                        "ไม่พบกลุ่มเรียนจากชื่อ Sheet \"{$sheetName}\" กรุณาตรวจสอบว่า group_code ตรงกับข้อมูลในระบบ",
                    ],
                ];

                continue;
            }

            $parsed = $this->parseStudentImportSheet($sheet, $group);
            $parsedSheets[$sheetName] = $parsed;

            foreach ($parsed['rows'] as $row) {
                if (!empty($row['student_code'])) {
                    $globalStudentCodes[$row['student_code']][] = [
                        'sheet' => $sheetName,
                        'row_number' => $row['row_number'],
                    ];
                }

                if (!empty($row['citizen_id'])) {
                    $globalCitizenIds[$row['citizen_id']][] = [
                        'sheet' => $sheetName,
                        'row_number' => $row['row_number'],
                    ];
                }
            }
        }

        $this->applyCrossSheetDuplicateErrors(
            $parsedSheets,
            $globalStudentCodes,
            'student_code',
            'รหัสนักศึกษา'
        );

        $this->applyCrossSheetDuplicateErrors(
            $parsedSheets,
            $globalCitizenIds,
            'citizen_id',
            'เลขบัตรประชาชน'
        );

        $totalCreated = 0;
        $totalUpdated = 0;
        $successSheets = 0;
        $failedSheets = 0;

        foreach ($parsedSheets as $sheetName => $parsed) {
            $group = $parsed['group'];

            if (count($parsed['errors']) > 0 || !$group) {
                $failedSheets++;

                $results[] = [
                    'sheet' => $sheetName,
                    'group_code' => $sheetName,
                    'group_name' => $group?->name_th,
                    'status' => 'failed',
                    'created_count' => 0,
                    'updated_count' => 0,
                    'total_count' => count($parsed['rows']),
                    'errors' => $parsed['errors'],
                ];

                continue;
            }

            $createdCount = 0;
            $updatedCount = 0;

            DB::transaction(function () use (
                $parsed,
                $group,
                &$createdCount,
                &$updatedCount
            ) {
                foreach ($parsed['rows'] as $row) {
                    $student = Student::query()
                        ->where('student_code', $row['student_code'])
                        ->first();

                    $payload = [
                        'student_group_id' => $group->id,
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

            $successSheets++;
            $totalCreated += $createdCount;
            $totalUpdated += $updatedCount;

            $results[] = [
                'sheet' => $sheetName,
                'group_code' => $sheetName,
                'group_name' => $group->name_th,
                'status' => 'success',
                'created_count' => $createdCount,
                'updated_count' => $updatedCount,
                'total_count' => $createdCount + $updatedCount,
                'errors' => [],
            ];
        }

        return response()->json([
            'message' => "นำเข้าเสร็จสิ้น สำเร็จ {$successSheets} กลุ่ม ไม่สำเร็จ {$failedSheets} กลุ่ม",
            'success_sheets' => $successSheets,
            'failed_sheets' => $failedSheets,
            'created_count' => $totalCreated,
            'updated_count' => $totalUpdated,
            'success_count' => $totalCreated + $totalUpdated,
            'has_errors' => $failedSheets > 0,
            'results' => $results,
        ]);
    }

    private function buildStudentImportReadmeSheet($sheet): void
    {
        $sheet->setShowGridlines(false);

        $sheet->setCellValue('A1', 'คำแนะนำการนำเข้านักเรียน/นักศึกษา');
        $sheet->setCellValue('A3', '1. ระบบจะอ่านชื่อ Sheet เป็น group_code ของกลุ่มผู้เรียน');
        $sheet->setCellValue('A4', '2. 1 Sheet = 1 กลุ่มผู้เรียน');
        $sheet->setCellValue('A5', '3. ห้ามเปลี่ยนหัวตารางภาษาอังกฤษในแถวที่ 3');
        $sheet->setCellValue('A6', '4. แถวที่ 5 เป็นข้อมูลตัวอย่าง ระบบจะข้ามให้อัตโนมัติ');
        $sheet->setCellValue('A7', '5. เริ่มกรอกข้อมูลจริงตั้งแต่แถวที่ 6');
        $sheet->setCellValue('A8', '6. วันเกิดสามารถกรอกเป็น พ.ศ. ได้ เช่น 01/01/2550');
        $sheet->setCellValue('A9', '7. หาก Sheet ใดมีข้อผิดพลาด ระบบจะไม่บันทึก Sheet นั้น แต่ Sheet อื่นที่ถูกต้องจะบันทึกได้');
        $sheet->setCellValue('A10', '8. แนะนำไม่เกิน 20 Sheet ต่อไฟล์ และระบบจำกัดสูงสุด 30 Sheet ต่อไฟล์');

        $sheet->getStyle('A1')->applyFromArray([
            'font' => [
                'bold' => true,
                'size' => 16,
                'color' => ['rgb' => '111827'],
            ],
        ]);

        $sheet->getStyle('A3:A10')->applyFromArray([
            'font' => [
                'size' => 12,
                'color' => ['rgb' => '334155'],
            ],
        ]);

        $sheet->getColumnDimension('A')->setWidth(120);
        $sheet->getRowDimension(1)->setRowHeight(28);
    }

    private function buildStudentImportGroupSheet($sheet, StudentGroup $group): void
    {
        $sheet->setShowGridlines(false);

        $lastColumn = 'K';
        $exampleRow = 5;
        $dataStartRow = 6;
        $dataRowCount = 25;
        $dataEndRow = $dataStartRow + $dataRowCount - 1;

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
        $sheet->setCellValue('A1', $this->makeImportTemplateTitle($group));

        $sheet->mergeCells("A2:{$lastColumn}2");
        $sheet->setCellValue(
            'A2',
            "Sheet นี้ใช้สำหรับกลุ่ม {$group->group_code} | แถวที่ 5 เป็นข้อมูลตัวอย่าง ระบบจะข้ามให้อัตโนมัติ | เริ่มกรอกข้อมูลจริงตั้งแต่แถวที่ 6"
        );

        foreach ($headers as $index => $header) {
            $column = chr(65 + $index);
            $sheet->setCellValue("{$column}3", $header);
        }

        foreach ($thaiHeaders as $index => $header) {
            $column = chr(65 + $index);
            $sheet->setCellValue("{$column}4", $header);
        }

        foreach (['A', 'B', 'H'] as $column) {
            $sheet->getStyle("{$column}{$dataStartRow}:{$column}{$dataEndRow}")
                ->getNumberFormat()
                ->setFormatCode('@');
        }

        for ($row = $dataStartRow; $row <= $dataEndRow; $row++) {
            $sheet->setCellValueExplicit("A{$row}", '', DataType::TYPE_STRING);
            $sheet->setCellValueExplicit("B{$row}", '', DataType::TYPE_STRING);
            $sheet->setCellValueExplicit("H{$row}", '', DataType::TYPE_STRING);
        }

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

        $sheet->getColumnDimension('A')->setWidth(18);
        $sheet->getColumnDimension('B')->setWidth(18);
        $sheet->getColumnDimension('C')->setWidth(12);
        $sheet->getColumnDimension('D')->setWidth(18);
        $sheet->getColumnDimension('E')->setWidth(18);
        $sheet->getColumnDimension('F')->setWidth(12);
        $sheet->getColumnDimension('G')->setWidth(15);
        $sheet->getColumnDimension('H')->setWidth(15);
        $sheet->getColumnDimension('I')->setWidth(28);
        $sheet->getColumnDimension('J')->setWidth(38);
        $sheet->getColumnDimension('K')->setWidth(28);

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
            $validation->setPrompt('เลือกได้เฉพาะ ชาย, หญิง, อื่น ๆ');
        }

        $sheet->freezePane('A6');
    }

    private function parseStudentImportSheet($sheet, StudentGroup $group): array
    {
        $highestRow = $sheet->getHighestDataRow();
        $headerRow = $this->detectHeaderRow($sheet, $highestRow);
        $startRow = $headerRow + 2;

        $rows = [];
        $errors = [];
        $seenStudentCodes = [];
        $seenCitizenIds = [];

        for ($rowNumber = $startRow; $rowNumber <= $highestRow; $rowNumber++) {
            $row = [
                'row_number' => $rowNumber,
                'citizen_id' => $this->readCell($sheet, "A{$rowNumber}"),
                'student_code' => $this->readCell($sheet, "B{$rowNumber}"),
                'prefix' => $this->readCell($sheet, "C{$rowNumber}"),
                'first_name' => $this->readCell($sheet, "D{$rowNumber}"),
                'last_name' => $this->readCell($sheet, "E{$rowNumber}"),
                'gender' => $this->normalizeGender($this->readCell($sheet, "F{$rowNumber}")),
                'birth_date' => $this->normalizeExcelDate($sheet->getCell("G{$rowNumber}")->getValue()),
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
                    $errors[] = "แถวที่ {$rowNumber}: รหัสนักศึกษา {$row['student_code']} ซ้ำกับแถวที่ {$seenStudentCodes[$row['student_code']]} ใน Sheet เดียวกัน";
                }

                $seenStudentCodes[$row['student_code']] = $rowNumber;
            }

            if ($row['citizen_id']) {
                if (isset($seenCitizenIds[$row['citizen_id']])) {
                    $errors[] = "แถวที่ {$rowNumber}: เลขบัตรประชาชน {$row['citizen_id']} ซ้ำกับแถวที่ {$seenCitizenIds[$row['citizen_id']]} ใน Sheet เดียวกัน";
                }

                $seenCitizenIds[$row['citizen_id']] = $rowNumber;
            }

            if ($row['student_code']) {
                $existingStudent = Student::query()
                    ->where('student_code', $row['student_code'])
                    ->first();

                if (
                    $existingStudent &&
                    (int) $existingStudent->student_group_id !== (int) $group->id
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

        if (count($rows) > 60) {
            $errors[] = 'Sheet นี้มีข้อมูล ' . count($rows) . ' แถว เกินจำนวนสูงสุด 60 แถวต่อ Sheet';
        }

        if (count($rows) === 0) {
            $errors[] = 'ไม่พบข้อมูลนักเรียน/นักศึกษาใน Sheet นี้';
        }

        return [
            'sheet' => trim($sheet->getTitle()),
            'group' => $group,
            'rows' => $rows,
            'errors' => $errors,
        ];
    }

    private function applyCrossSheetDuplicateErrors(
        array &$parsedSheets,
        array $items,
        string $field,
        string $label
    ): void {
        foreach ($items as $value => $occurrences) {
            $sheetNames = collect($occurrences)
                ->pluck('sheet')
                ->unique()
                ->values();

            if ($sheetNames->count() <= 1) {
                continue;
            }

            $whereText = collect($occurrences)
                ->map(fn($item) => "{$item['sheet']} แถวที่ {$item['row_number']}")
                ->implode(', ');

            foreach ($occurrences as $item) {
                $sheet = $item['sheet'];

                if (!isset($parsedSheets[$sheet])) {
                    continue;
                }

                $parsedSheets[$sheet]['errors'][] =
                    "แถวที่ {$item['row_number']}: {$label} {$value} ซ้ำข้าม Sheet ({$whereText})";
            }
        }
    }

    private function makeImportTemplateTitle(StudentGroup $group): string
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

        $advisorText = $advisorNames ?: '................................';

        return "รายชื่อ {$learnerWord} ชั้น {$groupName} แผนก{$departmentName} ครูที่ปรึกษา {$advisorText}";
    }

    private function validateExcelSheetTitle(?string $title): void
    {
        $title = trim((string) $title);

        if ($title === '') {
            throw ValidationException::withMessages([
                'group_ids' => ['พบกลุ่มเรียนที่ไม่มี group_code กรุณากำหนด group_code ก่อนสร้าง Template'],
            ]);
        }

        if (mb_strlen($title) > 31) {
            throw ValidationException::withMessages([
                'group_ids' => ["group_code \"{$title}\" ยาวเกิน 31 ตัวอักษร ไม่สามารถใช้เป็นชื่อ Sheet ใน Excel ได้"],
            ]);
        }

        if (preg_match('/[:\\\\\/\\?\\*\\[\\]]/', $title)) {
            throw ValidationException::withMessages([
                'group_ids' => ["group_code \"{$title}\" มีอักขระที่ Excel ไม่อนุญาตให้ใช้เป็นชื่อ Sheet"],
            ]);
        }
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
            ->except(['row_number', 'status', 'is_active'])
            ->filter(fn($value) => $value !== null && $value !== '')
            ->isEmpty();
    }

    private function isExampleImportRow(array $row): bool
    {
        return ($row['citizen_id'] ?? null) === '1234567890123'
            && ($row['student_code'] ?? null) === '672199999';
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
            return trim((string) $value);
        }
    }

    private function rules(?Student $student = null): array
    {
        return [
            'user_id' => ['nullable', 'exists:users,id'],

            'student_group_id' => ['required', 'exists:student_groups,id'],

            'student_code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('students', 'student_code')->ignore($student?->id),
            ],

            'citizen_id' => [
                'nullable',
                'string',
                'size:13',
                Rule::unique('students', 'citizen_id')->ignore($student?->id),
            ],

            'prefix' => ['nullable', 'string', 'max:20'],
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],

            'gender' => ['nullable', 'in:male,female,other'],
            'birth_date' => ['nullable', 'date'],

            'phone' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:255'],

            'address' => ['nullable', 'string'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],

            'status' => ['required', 'in:studying,graduated,resigned,inactive'],
            'is_active' => ['boolean'],
            'description' => ['nullable', 'string'],

            'guardians' => ['nullable', 'array'],
            'guardians.*.guardian_id' => ['required_with:guardians', 'exists:guardians,id'],
            'guardians.*.relationship' => ['nullable', 'string', 'max:100'],
            'guardians.*.is_primary' => ['boolean'],
            'guardians.*.can_receive_notification' => ['boolean'],

            'new_guardians' => ['nullable', 'array'],
            'new_guardians.*.name_prefix_id' => ['nullable', 'exists:name_prefixes,id'],
            'new_guardians.*.custom_prefix' => ['nullable', 'string', 'max:100'],
            'new_guardians.*.citizen_id' => ['nullable', 'string', 'max:13'],
            'new_guardians.*.first_name' => ['required_with:new_guardians', 'string', 'max:100'],
            'new_guardians.*.last_name' => ['required_with:new_guardians', 'string', 'max:100'],
            'new_guardians.*.phone' => ['nullable', 'string', 'max:30'],
            'new_guardians.*.email' => ['nullable', 'email', 'max:255'],
            'new_guardians.*.line_id' => ['nullable', 'string', 'max:100'],
            'new_guardians.*.occupation' => ['nullable', 'string', 'max:150'],
            'new_guardians.*.address' => ['nullable', 'string'],
            'new_guardians.*.relationship' => ['nullable', 'string', 'max:100'],
            'new_guardians.*.is_primary' => ['boolean'],
            'new_guardians.*.can_receive_notification' => ['boolean'],
        ];
    }

    private function syncGuardians(Student $student, array $validated): void
    {
        $syncData = [];

        foreach ($validated['guardians'] ?? [] as $item) {
            if (empty($item['guardian_id'])) {
                continue;
            }

            $syncData[$item['guardian_id']] = [
                'relationship' => $item['relationship'] ?? null,
                'is_primary' => $item['is_primary'] ?? false,
                'can_receive_notification' => $item['can_receive_notification'] ?? true,
            ];
        }

        foreach ($validated['new_guardians'] ?? [] as $item) {
            if (empty($item['first_name']) || empty($item['last_name'])) {
                continue;
            }

            $guardian = Guardian::create([
                'name_prefix_id' => $item['name_prefix_id'] ?? null,
                'custom_prefix' => $item['custom_prefix'] ?? null,
                'citizen_id' => $item['citizen_id'] ?? null,
                'first_name' => $item['first_name'],
                'last_name' => $item['last_name'],
                'phone' => $item['phone'] ?? null,
                'email' => $item['email'] ?? null,
                'line_id' => $item['line_id'] ?? null,
                'occupation' => $item['occupation'] ?? null,
                'address' => $item['address'] ?? null,
                'is_active' => true,
            ]);

            $syncData[$guardian->id] = [
                'relationship' => $item['relationship'] ?? null,
                'is_primary' => $item['is_primary'] ?? false,
                'can_receive_notification' => $item['can_receive_notification'] ?? true,
            ];
        }

        $student->guardians()->sync($syncData);
    }
}
