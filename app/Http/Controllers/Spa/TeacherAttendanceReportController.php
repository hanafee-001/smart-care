<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Services\Attendance\TeacherAttendanceReportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\PageSetup;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Mpdf\HTMLParserMode;
use Mpdf\Mpdf;

class TeacherAttendanceReportController extends Controller
{
    public function overview(
        Request $request,
        TeacherAttendanceReportService $reportService
    ) {
        return response()->json(
            $reportService->overview($request->user())
        );
    }

    public function summary(
        Request $request,
        TeacherAttendanceReportService $reportService
    ) {
        $validated = $request->validate([
            'subject_id' => ['required', 'integer', 'exists:subjects,id'],
            'student_group_id' => ['required', 'integer', 'exists:student_groups,id'],
        ]);

        return response()->json(
            $reportService->summary(
                $request->user(),
                (int) $validated['subject_id'],
                (int) $validated['student_group_id']
            )
        );
    }

    public function exportExcel(
        Request $request,
        TeacherAttendanceReportService $reportService
    ) {
        $subjectIds = $this->validatedSubjectIds($request);

        $dataset = $reportService->exportDataset(
            $request->user(),
            $subjectIds
        );

        $spreadsheet = new Spreadsheet();
        $spreadsheet->removeSheetByIndex(0);

        $usedSheetTitles = [];

        foreach ($dataset['subjects'] as $subjectBundle) {
            $sheet = $spreadsheet->createSheet();

            $sheetTitle = $this->uniqueSheetTitle(
                $subjectBundle['overview']['subject_code']
                    ?: "subject-{$subjectBundle['overview']['id']}",
                $usedSheetTitles
            );

            $sheet->setTitle($sheetTitle);
            $this->writeSubjectSheet($sheet, $subjectBundle, $dataset['term']);
        }

        abort_if(
            $spreadsheet->getSheetCount() === 0,
            422,
            'ไม่พบข้อมูลรายวิชาสำหรับสร้างไฟล์ Excel'
        );

        $spreadsheet->setActiveSheetIndex(0);

        $fileName = $this->exportFileName(
            'attendance-report',
            $dataset['term'],
            'xlsx'
        );

        return response()->streamDownload(function () use ($spreadsheet) {
            $writer = new Xlsx($spreadsheet);
            $writer->save('php://output');
            $spreadsheet->disconnectWorksheets();
        }, $fileName, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Cache-Control' => 'max-age=0, no-cache, no-store, must-revalidate',
        ]);
    }

    public function exportPdf(
        Request $request,
        TeacherAttendanceReportService $reportService
    ) {
        $subjectIds = $this->validatedSubjectIds($request);

        $dataset = $reportService->exportDataset(
            $request->user(),
            $subjectIds
        );

        $tempDirectory = storage_path('app/mpdf');

        if (! File::isDirectory($tempDirectory)) {
            File::makeDirectory($tempDirectory, 0755, true);
        }

        $mpdf = new Mpdf([
            'mode' => 'utf-8',
            'format' => 'A4-L',
            'default_font' => 'garuda',
            'margin_left' => 7,
            'margin_right' => 7,
            'margin_top' => 7,
            'margin_bottom' => 10,
            'margin_header' => 0,
            'margin_footer' => 4,
            'tempDir' => $tempDirectory,
        ]);

        $mpdf->SetTitle('รายงานการเข้าเรียนรายวิชา');
        $mpdf->SetAuthor(config('app.name', 'Smart Care'));
        $mpdf->SetHTMLFooter(
            '<div style="text-align:right; color:#64748b; font-size:7pt;">'
            . 'หน้า {PAGENO} / {nbpg}'
            . '</div>'
        );

        $html = view('exports.teacher-attendance-report-pdf', [
            'dataset' => $dataset,
        ])->render();

        abort_if(
            trim(strip_tags($html)) === '',
            500,
            'ไม่พบเนื้อหาสำหรับสร้างไฟล์ PDF'
        );

        // อนุญาตให้ mPDF ย่อตารางเล็กน้อยเมื่อจำเป็น เพื่อให้ทุกสัปดาห์อยู่ในตารางเดียว
        $mpdf->shrink_tables_to_fit = 1.4;

        $mpdf->WriteHTML(
            $html,
            HTMLParserMode::DEFAULT_MODE
        );

        $fileName = $this->exportFileName(
            'attendance-report',
            $dataset['term'],
            'pdf'
        );

        $pdfBinary = $mpdf->OutputBinaryData();

        return response(
            $pdfBinary,
            200,
            [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'attachment; filename="' . $fileName . '"',
                'Content-Length' => strlen($pdfBinary),
                'Cache-Control' => 'private, no-store, max-age=0',
            ]
        );
    }

    private function validatedSubjectIds(Request $request): array
    {
        $validated = $request->validate([
            'subject_ids' => ['required', 'array', 'min:1'],
            'subject_ids.*' => ['required', 'integer', 'distinct', 'exists:subjects,id'],
        ]);

        return collect($validated['subject_ids'])
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();
    }

    private function writeSubjectSheet(
        Worksheet $sheet,
        array $subjectBundle,
        array $term
    ): void {
        $sheet->setShowGridlines(false);

        $subject = $subjectBundle['overview'];
        $groups = $subjectBundle['groups'] ?? [];

        $maxColumnCount = collect($groups)
            ->map(function (array $groupBundle) {
                $report = $groupBundle['report'];
                $attendanceColumnCount = collect($report['weeks'] ?? [])
                    ->sum(fn (array $week) => count($week['columns'] ?? []));

                return 2
                    + $attendanceColumnCount
                    + count($report['summary_columns'] ?? []);
            })
            ->max() ?: 2;

        $sheetLastColumn = Coordinate::stringFromColumnIndex($maxColumnCount);

        $sheet->mergeCells("A1:{$sheetLastColumn}1");
        $sheet->setCellValue(
            'A1',
            trim(($subject['subject_code'] ? "{$subject['subject_code']} " : '') . ($subject['name_th'] ?? ''))
        );

        $sheet->mergeCells("A2:{$sheetLastColumn}2");
        $sheet->setCellValue(
            'A2',
            ($term['label'] ?? '-') . ' | รายงานการเข้าเรียนรายวิชา'
        );

        $sheet->getStyle("A1:{$sheetLastColumn}1")->applyFromArray([
            'font' => [
                'bold' => true,
                'size' => 15,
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

        $sheet->getStyle("A2:{$sheetLastColumn}2")->applyFromArray([
            'font' => [
                'bold' => true,
                'size' => 10,
                'color' => ['rgb' => '475569'],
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

        $sheet->getRowDimension(1)->setRowHeight(28);
        $sheet->getRowDimension(2)->setRowHeight(22);

        $row = 4;

        foreach ($groups as $groupBundle) {
            $report = $groupBundle['report'];
            $weeks = $report['weeks'] ?? [];
            $students = $report['students'] ?? [];
            $summaryColumns = $report['summary_columns'] ?? [];

            $attendanceColumnCount = collect($weeks)
                ->sum(fn (array $week) => count($week['columns'] ?? []));

            $groupLastColumnIndex = 2
                + $attendanceColumnCount
                + count($summaryColumns);

            $groupLastColumn = Coordinate::stringFromColumnIndex(
                max(2, $groupLastColumnIndex)
            );

            $sheet->mergeCells("A{$row}:{$groupLastColumn}{$row}");
            $sheet->setCellValue(
                "A{$row}",
                'กลุ่มเรียน: '
                    . ($report['group']['short_name_th']
                        ?? $groupBundle['overview']['label']
                        ?? $report['group']['name_th']
                        ?? '-')
                    . ' | นักเรียน/นักศึกษา '
                    . count($students)
                    . ' คน'
            );

            $sheet->getStyle("A{$row}:{$groupLastColumn}{$row}")->applyFromArray([
                'font' => [
                    'bold' => true,
                    'size' => 11,
                    'color' => ['rgb' => '312E81'],
                ],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => 'DDD6FE'],
                ],
                'alignment' => [
                    'horizontal' => Alignment::HORIZONTAL_LEFT,
                    'vertical' => Alignment::VERTICAL_CENTER,
                ],
                'borders' => $this->thinBorders('A5B4FC'),
            ]);

            $sheet->getRowDimension($row)->setRowHeight(24);
            $row++;

            $headerTopRow = $row;
            $headerBottomRow = $row + 1;

            $sheet->setCellValue("A{$headerTopRow}", 'รหัสนักศึกษา');
            $sheet->mergeCells("A{$headerTopRow}:A{$headerBottomRow}");

            $sheet->setCellValue("B{$headerTopRow}", 'ชื่อ-สกุล');
            $sheet->mergeCells("B{$headerTopRow}:B{$headerBottomRow}");

            $columnIndex = 3;

            foreach ($weeks as $week) {
                $weekColumns = $week['columns'] ?? [];

                if (count($weekColumns) === 0) {
                    continue;
                }

                $weekStartColumnIndex = $columnIndex;
                $weekEndColumnIndex = $columnIndex + count($weekColumns) - 1;
                $weekStartColumn = Coordinate::stringFromColumnIndex($weekStartColumnIndex);
                $weekEndColumn = Coordinate::stringFromColumnIndex($weekEndColumnIndex);

                if ($weekStartColumnIndex < $weekEndColumnIndex) {
                    $sheet->mergeCells(
                        "{$weekStartColumn}{$headerTopRow}:{$weekEndColumn}{$headerTopRow}"
                    );
                }

                $sheet->setCellValue(
                    "{$weekStartColumn}{$headerTopRow}",
                    (string) ($week['week_no'] ?? '')
                );

                foreach ($weekColumns as $column) {
                    $columnName = Coordinate::stringFromColumnIndex($columnIndex);

                    $sheet->setCellValue(
                        "{$columnName}{$headerBottomRow}",
                        trim(
                            ($column['day_label'] ?? '')
                            . "\n"
                            . ($column['date_label'] ?? '')
                        )
                    );

                    $sheet->getColumnDimension($columnName)->setWidth(5.2);
                    $columnIndex++;
                }
            }

            foreach ($summaryColumns as $summaryColumn) {
                $columnName = Coordinate::stringFromColumnIndex($columnIndex);

                $sheet->setCellValue(
                    "{$columnName}{$headerTopRow}",
                    $summaryColumn['label'] ?? $summaryColumn['key']
                );
                $sheet->mergeCells(
                    "{$columnName}{$headerTopRow}:{$columnName}{$headerBottomRow}"
                );
                $sheet->getColumnDimension($columnName)->setWidth(
                    $summaryColumn['key'] === 'percent' ? 8.5 : 7.5
                );

                $columnIndex++;
            }

            $headerRange = "A{$headerTopRow}:{$groupLastColumn}{$headerBottomRow}";

            $sheet->getStyle($headerRange)->applyFromArray([
                'font' => [
                    'bold' => true,
                    'size' => 9,
                    'color' => ['rgb' => 'FFFFFF'],
                ],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '5B21B6'],
                ],
                'alignment' => [
                    'horizontal' => Alignment::HORIZONTAL_CENTER,
                    'vertical' => Alignment::VERTICAL_CENTER,
                    'wrapText' => true,
                ],
                'borders' => $this->thinBorders('C4B5FD'),
            ]);

            $sheet->getStyle("C{$headerBottomRow}:{$groupLastColumn}{$headerBottomRow}")
                ->getFill()
                ->setFillType(Fill::FILL_SOLID)
                ->getStartColor()
                ->setRGB('7C3AED');

            $sheet->getRowDimension($headerTopRow)->setRowHeight(22);
            $sheet->getRowDimension($headerBottomRow)->setRowHeight(34);

            $row = $headerBottomRow + 1;

            foreach ($students as $studentIndex => $student) {
                $dataRow = $row;

                $sheet->setCellValueExplicit(
                    "A{$dataRow}",
                    (string) ($student['student_code'] ?? ''),
                    DataType::TYPE_STRING
                );
                $sheet->setCellValue(
                    "B{$dataRow}",
                    $student['full_name'] ?? '-'
                );

                $columnIndex = 3;

                foreach ($weeks as $week) {
                    foreach (($week['columns'] ?? []) as $column) {
                        $columnName = Coordinate::stringFromColumnIndex($columnIndex);
                        $record = $student['records'][$column['key']] ?? null;
                        $status = $record['status'] ?? null;

                        $sheet->setCellValue(
                            "{$columnName}{$dataRow}",
                            $this->attendanceSymbol($status)
                        );

                        $sheet->getStyle("{$columnName}{$dataRow}")
                            ->applyFromArray($this->attendanceCellStyle($status));

                        $columnIndex++;
                    }
                }

                foreach ($summaryColumns as $summaryColumn) {
                    $columnName = Coordinate::stringFromColumnIndex($columnIndex);
                    $key = $summaryColumn['key'];
                    $value = $student['summary'][$key] ?? 0;

                    if ($key === 'percent') {
                        $sheet->setCellValue(
                            "{$columnName}{$dataRow}",
                            ((float) $value) / 100
                        );
                        $sheet->getStyle("{$columnName}{$dataRow}")
                            ->getNumberFormat()
                            ->setFormatCode('0.00%');
                    } else {
                        $sheet->setCellValue(
                            "{$columnName}{$dataRow}",
                            is_numeric($value) ? (float) $value : $value
                        );
                    }

                    $columnIndex++;
                }

                $rowFill = $studentIndex % 2 === 0
                    ? 'FFFFFF'
                    : 'F8FAFC';

                $sheet->getStyle("A{$dataRow}:{$groupLastColumn}{$dataRow}")
                    ->applyFromArray([
                        'alignment' => [
                            'vertical' => Alignment::VERTICAL_CENTER,
                        ],
                        'borders' => $this->thinBorders('E2E8F0'),
                    ]);

                $sheet->getStyle("A{$dataRow}:B{$dataRow}")
                    ->getFill()
                    ->setFillType(Fill::FILL_SOLID)
                    ->getStartColor()
                    ->setRGB($rowFill);

                if (count($summaryColumns) > 0) {
                    $summaryStartColumn = Coordinate::stringFromColumnIndex(
                        3 + $attendanceColumnCount
                    );

                    $sheet->getStyle(
                        "{$summaryStartColumn}{$dataRow}:{$groupLastColumn}{$dataRow}"
                    )
                        ->getFill()
                        ->setFillType(Fill::FILL_SOLID)
                        ->getStartColor()
                        ->setRGB($rowFill);
                }

                $sheet->getStyle("A{$dataRow}")
                    ->getAlignment()
                    ->setHorizontal(Alignment::HORIZONTAL_CENTER);

                $sheet->getStyle("B{$dataRow}")
                    ->getAlignment()
                    ->setHorizontal(Alignment::HORIZONTAL_LEFT);

                if ($groupLastColumnIndex >= 3) {
                    $sheet->getStyle("C{$dataRow}:{$groupLastColumn}{$dataRow}")
                        ->getAlignment()
                        ->setHorizontal(Alignment::HORIZONTAL_CENTER);
                }

                $sheet->getRowDimension($dataRow)->setRowHeight(21);
                $row++;
            }

            if (count($students) === 0) {
                $sheet->mergeCells("A{$row}:{$groupLastColumn}{$row}");
                $sheet->setCellValue(
                    "A{$row}",
                    'ไม่พบรายชื่อนักเรียน/นักศึกษาในรายวิชาและกลุ่มเรียนนี้'
                );
                $sheet->getStyle("A{$row}:{$groupLastColumn}{$row}")
                    ->applyFromArray([
                        'font' => [
                            'italic' => true,
                            'color' => ['rgb' => '64748B'],
                        ],
                        'alignment' => [
                            'horizontal' => Alignment::HORIZONTAL_CENTER,
                        ],
                        'borders' => $this->thinBorders('E2E8F0'),
                    ]);
                $row++;
            }

            $legendText = collect($report['legend_items'] ?? [])
                ->map(function (array $item) {
                    return $this->attendanceSymbol(
                        $item['status'] === 'none' ? null : $item['status']
                    ) . ' ' . ($item['label'] ?? '');
                })
                ->implode('   |   ');

            $sheet->mergeCells("A{$row}:{$groupLastColumn}{$row}");
            $sheet->setCellValue("A{$row}", 'สัญลักษณ์: ' . $legendText);

            $sheet->getStyle("A{$row}:{$groupLastColumn}{$row}")
                ->applyFromArray([
                    'font' => [
                        'italic' => true,
                        'size' => 9,
                        'color' => ['rgb' => '475569'],
                    ],
                    'fill' => [
                        'fillType' => Fill::FILL_SOLID,
                        'startColor' => ['rgb' => 'F1F5F9'],
                    ],
                    'alignment' => [
                        'horizontal' => Alignment::HORIZONTAL_LEFT,
                        'vertical' => Alignment::VERTICAL_CENTER,
                    ],
                    'borders' => $this->thinBorders('CBD5E1'),
                ]);

            $row += 2;
        }

        $sheet->getColumnDimension('A')->setWidth(16);
        $sheet->getColumnDimension('B')->setWidth(28);

        $sheet->freezePane('C6');
        $sheet->setSelectedCell('A1');

        $sheet->getPageSetup()
            ->setOrientation(PageSetup::ORIENTATION_LANDSCAPE)
            ->setPaperSize(PageSetup::PAPERSIZE_A4)
            ->setFitToPage(true)
            ->setFitToWidth(1)
            ->setFitToHeight(0);

        $sheet->getPageMargins()
            ->setTop(0.3)
            ->setRight(0.25)
            ->setBottom(0.35)
            ->setLeft(0.25)
            ->setHeader(0.15)
            ->setFooter(0.15);

        $sheet->getHeaderFooter()
            ->setOddFooter('&L' . ($term['label'] ?? '') . '&RPage &P / &N');
    }

    private function attendanceSymbol(?string $status): string
    {
        return match ($status) {
            'present', 'late' => '✓',
            'personal_leave' => 'ก',
            'sick_leave' => 'ป',
            'absent' => '×',
            default => '-',
        };
    }

    private function attendanceCellStyle(?string $status): array
    {
        [$fontColor, $fillColor] = match ($status) {
            'present' => ['047857', 'ECFDF5'],
            'late' => ['B45309', 'FFFBEB'],
            'personal_leave' => ['1D4ED8', 'EFF6FF'],
            'sick_leave' => ['0E7490', 'ECFEFF'],
            'absent' => ['BE123C', 'FFF1F2'],
            default => ['94A3B8', 'F8FAFC'],
        };

        return [
            'font' => [
                'bold' => true,
                'color' => ['rgb' => $fontColor],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => $fillColor],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ];
    }

    private function thinBorders(string $color): array
    {
        return [
            'allBorders' => [
                'borderStyle' => Border::BORDER_THIN,
                'color' => ['rgb' => $color],
            ],
        ];
    }

    private function uniqueSheetTitle(
        string $subjectCode,
        array &$usedTitles
    ): string {
        $baseTitle = preg_replace(
            '/[\\\\\\/\\?\\*\\[\\]:]+/u',
            '-',
            trim($subjectCode)
        );

        $baseTitle = trim($baseTitle ?: 'Subject', " ' ");
        $baseTitle = mb_substr($baseTitle ?: 'Subject', 0, 31);
        $title = $baseTitle;
        $suffix = 2;

        while (in_array(mb_strtolower($title), $usedTitles, true)) {
            $suffixText = "-{$suffix}";
            $title = mb_substr(
                $baseTitle,
                0,
                31 - mb_strlen($suffixText)
            ) . $suffixText;
            $suffix++;
        }

        $usedTitles[] = mb_strtolower($title);

        return $title;
    }

    private function exportFileName(
        string $prefix,
        array $term,
        string $extension
    ): string {
        $termNo = $term['term_no'] ?? 'term';
        $label = (string) ($term['label'] ?? '');
        $year = null;

        if (preg_match('/(\d{4})\s*$/u', $label, $matches)) {
            $year = $matches[1];
        }

        $year = $year ?: now()->format('Y');

        return "{$prefix}-{$termNo}-{$year}.{$extension}";
    }
}
