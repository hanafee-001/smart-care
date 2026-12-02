<?php

namespace App\Http\Controllers\Spa;

use App\Http\Controllers\Controller;
use App\Services\MorningAssembly\MorningAssemblyReportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Mpdf\HTMLParserMode;
use Mpdf\Mpdf;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\PageSetup;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class MorningAssemblyReportController extends Controller
{
    public function exportExcel(
        Request $request,
        MorningAssemblyReportService $reportService
    ) {
        $groupId = $this->validatedGroupId($request);

        $dataset = $reportService->exportDataset(
            $request->user(),
            $groupId
        );

        $spreadsheet = new Spreadsheet();

        /*
         * Sheet แรก = ภาพรวมทั้งภาคเรียนเหมือนรายงานเดิม
         */
        $summarySheet = $spreadsheet->getActiveSheet();
        $summarySheet->setTitle('รวมทั้งภาคเรียน');

        $this->writeReportSheet(
            $summarySheet,
            $dataset,
            $dataset['weeks'] ?? [],
            'รวมทั้งภาคเรียน',
            'สรุปสะสมถึงวันที่ ' . ($dataset['summary_until_date'] ?? '-'),
            fn(array $student) => $student['summary'] ?? []
        );

        /*
         * Sheet ถัดไป = แยกรายเดือน
         */
        foreach (($dataset['months'] ?? []) as $month) {
            $sheet = $spreadsheet->createSheet();
            $sheet->setTitle($this->safeSheetTitle($month['short_label'] ?? $month['key'] ?? 'เดือน'));

            $monthKey = $month['key'] ?? '';

            $this->writeReportSheet(
                $sheet,
                $dataset,
                $month['week_groups'] ?? [],
                $month['label'] ?? 'รายเดือน',
                'สรุปประจำเดือน ' . ($month['label'] ?? '-'),
                fn(array $student) => $student['monthly_summaries'][$monthKey] ?? []
            );
        }

        $spreadsheet->setActiveSheetIndex(0);

        $fileName = $this->exportFileName($dataset, 'xlsx');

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
        MorningAssemblyReportService $reportService
    ) {
        $groupId = $this->validatedGroupId($request);

        $dataset = $reportService->exportDataset(
            $request->user(),
            $groupId
        );

        $tempDirectory = storage_path('app/mpdf');

        if (! File::isDirectory($tempDirectory)) {
            File::makeDirectory($tempDirectory, 0755, true);
        }

        $mpdf = new Mpdf([
            'mode' => 'utf-8',
            'format' => 'A4-L',
            'default_font' => 'garuda',
            'margin_left' => 6,
            'margin_right' => 6,
            'margin_top' => 6,
            'margin_bottom' => 10,
            'margin_header' => 0,
            'margin_footer' => 4,
            'tempDir' => $tempDirectory,
        ]);

        $mpdf->SetTitle('รายงานสรุปการเข้าแถวหน้าเสาธง');
        $mpdf->SetAuthor(config('app.name', 'Smart Care'));
        $mpdf->SetHTMLFooter(
            '<div style="text-align:right; color:#64748b; font-size:7pt;">'
                . 'หน้า {PAGENO} / {nbpg}'
                . '</div>'
        );

        $html = view('exports.morning-assembly-report-pdf', [
            'dataset' => $dataset,
            'months' => $dataset['months'] ?? [],
        ])->render();

        abort_if(
            trim(strip_tags($html)) === '',
            500,
            'ไม่พบเนื้อหาสำหรับสร้างไฟล์ PDF'
        );

        /*
         * รายเดือนจะมีจำนวนช่องใกล้เคียง 4-5 สัปดาห์
         * A4 แนวนอนจึงยังอ่านได้โดยไม่ต้องบีบหนักเท่ารายงานทั้งภาคเรียน
         */
        $mpdf->shrink_tables_to_fit = 1.15;
        $mpdf->WriteHTML($html, HTMLParserMode::DEFAULT_MODE);

        $fileName = $this->exportFileName($dataset, 'pdf');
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

    private function validatedGroupId(Request $request): int
    {
        $validated = $request->validate([
            'student_group_id' => [
                'required',
                'integer',
                'exists:student_groups,id',
            ],
        ]);

        return (int) $validated['student_group_id'];
    }

    /**
     * ใช้ writer เดียวกันทั้ง Sheet รวมและ Sheet รายเดือน
     * ต่างกันเฉพาะชุดวันและชุด summary ที่ส่งเข้ามา
     */
    private function writeReportSheet(
        Worksheet $sheet,
        array $dataset,
        array $weekGroups,
        string $reportLabel,
        string $summaryLabel,
        callable $summaryResolver
    ): void {
        $sheet->setShowGridlines(false);

        $students = $dataset['students'] ?? [];
        $summaryColumns = $dataset['summary_columns'] ?? [];

        $attendanceColumnCount = collect($weekGroups)
            ->sum(fn(array $week) => count($week['columns'] ?? []));

        $lastColumnIndex = 2
            + $attendanceColumnCount
            + count($summaryColumns);

        $lastColumn = Coordinate::stringFromColumnIndex(
            max(2, $lastColumnIndex)
        );

        $groupLabel = $dataset['group']['short_name_th']
            ?? $dataset['group']['name_th']
            ?? '-';

        $sheet->mergeCells("A1:{$lastColumn}1");
        $sheet->setCellValue(
            'A1',
            'รายงานสรุปการเข้าแถวหน้าเสาธง - ' . $reportLabel
        );

        $sheet->mergeCells("A2:{$lastColumn}2");
        $sheet->setCellValue(
            'A2',
            ($dataset['term']['label'] ?? '-')
                . ' | กลุ่มเรียน '
                . $groupLabel
                . ' | นักเรียน/นักศึกษา '
                . count($students)
                . ' คน'
        );

        $sheet->mergeCells("A3:{$lastColumn}3");
        $sheet->setCellValue('A3', $summaryLabel);

        $sheet->getStyle("A1:{$lastColumn}1")->applyFromArray([
            'font' => [
                'bold' => true,
                'size' => 15,
                'color' => ['rgb' => 'FFFFFF'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => '2563EB'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ]);

        $sheet->getStyle("A2:{$lastColumn}3")->applyFromArray([
            'font' => [
                'bold' => true,
                'size' => 10,
                'color' => ['rgb' => '475569'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => 'EFF6FF'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ]);

        $headerTopRow = 5;
        $headerBottomRow = 6;

        $sheet->setCellValue("A{$headerTopRow}", 'รหัสนักศึกษา');
        $sheet->mergeCells("A{$headerTopRow}:A{$headerBottomRow}");

        $sheet->setCellValue("B{$headerTopRow}", 'ชื่อ-สกุล');
        $sheet->mergeCells("B{$headerTopRow}:B{$headerBottomRow}");

        $columnIndex = 3;

        foreach ($weekGroups as $week) {
            $columns = $week['columns'] ?? [];

            if (! count($columns)) {
                continue;
            }

            $weekStartIndex = $columnIndex;
            $weekEndIndex = $columnIndex + count($columns) - 1;
            $weekStartColumn = Coordinate::stringFromColumnIndex($weekStartIndex);
            $weekEndColumn = Coordinate::stringFromColumnIndex($weekEndIndex);

            if ($weekStartIndex < $weekEndIndex) {
                $sheet->mergeCells(
                    "{$weekStartColumn}{$headerTopRow}:{$weekEndColumn}{$headerTopRow}"
                );
            }

            $sheet->setCellValue(
                "{$weekStartColumn}{$headerTopRow}",
                (string) ($week['week_no'] ?? '')
            );

            foreach ($columns as $column) {
                $columnName = Coordinate::stringFromColumnIndex($columnIndex);

                $sheet->setCellValue(
                    "{$columnName}{$headerBottomRow}",
                    trim(
                        ($column['day_label'] ?? '')
                            . "\n"
                            . ($column['date_label'] ?? '')
                    )
                );

                $sheet->getColumnDimension($columnName)->setWidth(4.6);
                $columnIndex++;
            }
        }

        foreach ($summaryColumns as $summaryColumn) {
            $columnName = Coordinate::stringFromColumnIndex($columnIndex);
            $key = $summaryColumn['key'] ?? '';

            $sheet->setCellValue(
                "{$columnName}{$headerTopRow}",
                $summaryColumn['label'] ?? $key
            );
            $sheet->mergeCells(
                "{$columnName}{$headerTopRow}:{$columnName}{$headerBottomRow}"
            );

            $sheet->getColumnDimension($columnName)->setWidth(
                $key === 'attendance_percent' ? 7.5 : 6.5
            );

            $columnIndex++;
        }

        $headerRange = "A{$headerTopRow}:{$lastColumn}{$headerBottomRow}";

        $sheet->getStyle($headerRange)->applyFromArray([
            'font' => [
                'bold' => true,
                'size' => 8,
                'color' => ['rgb' => 'FFFFFF'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => '1D4ED8'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
                'wrapText' => true,
            ],
            'borders' => $this->thinBorders('BFDBFE'),
        ]);

        if ($attendanceColumnCount > 0) {
            $attendanceLastColumn = Coordinate::stringFromColumnIndex(
                2 + $attendanceColumnCount
            );

            $sheet->getStyle("C{$headerBottomRow}:{$attendanceLastColumn}{$headerBottomRow}")
                ->getFill()
                ->setFillType(Fill::FILL_SOLID)
                ->getStartColor()
                ->setRGB('3B82F6');
        }

        $row = 7;

        foreach ($students as $studentIndex => $student) {
            $sheet->setCellValueExplicit(
                "A{$row}",
                (string) ($student['student_code'] ?? ''),
                DataType::TYPE_STRING
            );

            $sheet->setCellValue(
                "B{$row}",
                $student['full_name'] ?? '-'
            );

            $rowFill = $studentIndex % 2 === 0 ? 'FFFFFF' : 'F8FAFC';

            $sheet->getStyle("A{$row}:{$lastColumn}{$row}")
                ->applyFromArray([
                    'alignment' => [
                        'vertical' => Alignment::VERTICAL_CENTER,
                    ],
                    'borders' => $this->thinBorders('E2E8F0'),
                ]);

            $sheet->getStyle("A{$row}:B{$row}")
                ->getFill()
                ->setFillType(Fill::FILL_SOLID)
                ->getStartColor()
                ->setRGB($rowFill);

            $nextColumnIndex = $this->writeAttendanceCells(
                $sheet,
                $row,
                $weekGroups,
                $student['records'] ?? []
            );

            $summary = $summaryResolver($student);
            $columnIndex = $nextColumnIndex;

            foreach ($summaryColumns as $summaryColumn) {
                $columnName = Coordinate::stringFromColumnIndex($columnIndex);
                $key = $summaryColumn['key'] ?? '';
                $value = $summary[$key] ?? 0;

                if ($key === 'attendance_percent') {
                    $sheet->setCellValue(
                        "{$columnName}{$row}",
                        ((float) $value) / 100
                    );
                    $sheet->getStyle("{$columnName}{$row}")
                        ->getNumberFormat()
                        ->setFormatCode('0.0%');
                } else {
                    $sheet->setCellValue(
                        "{$columnName}{$row}",
                        is_numeric($value) ? (float) $value : $value
                    );
                }

                $columnIndex++;
            }

            if (count($summaryColumns) > 0) {
                $summaryStartColumn = Coordinate::stringFromColumnIndex(
                    3 + $attendanceColumnCount
                );

                $sheet->getStyle(
                    "{$summaryStartColumn}{$row}:{$lastColumn}{$row}"
                )
                    ->getFill()
                    ->setFillType(Fill::FILL_SOLID)
                    ->getStartColor()
                    ->setRGB($rowFill);
            }

            $sheet->getStyle("A{$row}")
                ->getAlignment()
                ->setHorizontal(Alignment::HORIZONTAL_CENTER);

            $sheet->getStyle("B{$row}")
                ->getAlignment()
                ->setHorizontal(Alignment::HORIZONTAL_LEFT);

            if ($lastColumnIndex >= 3) {
                $sheet->getStyle("C{$row}:{$lastColumn}{$row}")
                    ->getAlignment()
                    ->setHorizontal(Alignment::HORIZONTAL_CENTER);
            }

            $sheet->getRowDimension($row)->setRowHeight(20);
            $row++;
        }

        if (count($students) === 0) {
            $sheet->mergeCells("A{$row}:{$lastColumn}{$row}");
            $sheet->setCellValue(
                "A{$row}",
                'ไม่พบรายชื่อนักเรียน/นักศึกษาในกลุ่มเรียนนี้'
            );
            $row++;
        }

        $legendText = collect($dataset['legend_items'] ?? [])
            ->map(function (array $item) {
                return trim(
                    (($item['symbol'] ?? '') !== '' ? ($item['symbol'] . ' ') : '')
                        . ($item['label'] ?? '')
                );
            })
            ->filter()
            ->implode('   |   ');

        $sheet->mergeCells("A{$row}:{$lastColumn}{$row}");
        $sheet->setCellValue("A{$row}", 'สัญลักษณ์: ' . $legendText);
        $sheet->getStyle("A{$row}:{$lastColumn}{$row}")->applyFromArray([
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

        $sheet->getColumnDimension('A')->setWidth(15);
        $sheet->getColumnDimension('B')->setWidth(28);

        $sheet->freezePane('C7');
        $sheet->setSelectedCell('A1');

        $sheet->getPageSetup()
            ->setOrientation(PageSetup::ORIENTATION_LANDSCAPE)
            ->setPaperSize(PageSetup::PAPERSIZE_A4)
            ->setFitToPage(true)
            ->setFitToWidth(1)
            ->setFitToHeight(0);

        $sheet->getPageMargins()
            ->setTop(0.3)
            ->setRight(0.2)
            ->setBottom(0.35)
            ->setLeft(0.2)
            ->setHeader(0.15)
            ->setFooter(0.15);

        $sheet->getHeaderFooter()
            ->setOddFooter('&L' . ($dataset['term']['label'] ?? '') . '&RPage &P / &N');
    }

    /**
     * เขียนช่องสถานะรายวัน และรวมช่วงที่ "ยกเว้น" ต่อเนื่องเป็น Merge Cell
     * เพื่อไม่ให้แสดงตัวอักษร ย ซ้ำเต็มทั้งแถว
     */
    private function writeAttendanceCells(
        Worksheet $sheet,
        int $row,
        array $weekGroups,
        array $records
    ): int {
        $columns = collect($weekGroups)
            ->flatMap(fn(array $week) => $week['columns'] ?? [])
            ->values()
            ->all();

        $index = 0;
        $count = count($columns);

        while ($index < $count) {
            $column = $columns[$index];
            $date = $column['date'] ?? null;
            $isInTerm = (bool) ($column['is_in_term'] ?? true);
            $status = $isInTerm
                ? ($records[$date]['status'] ?? null)
                : null;

            $columnIndex = 3 + $index;
            $columnName = Coordinate::stringFromColumnIndex($columnIndex);

            if ($status === 'exempted') {
                $endIndex = $index;

                while ($endIndex + 1 < $count) {
                    $nextColumn = $columns[$endIndex + 1];
                    $nextDate = $nextColumn['date'] ?? null;
                    $nextInTerm = (bool) ($nextColumn['is_in_term'] ?? true);
                    $nextStatus = $nextInTerm
                        ? ($records[$nextDate]['status'] ?? null)
                        : null;

                    if ($nextStatus !== 'exempted') {
                        break;
                    }

                    $endIndex++;
                }

                $endColumnName = Coordinate::stringFromColumnIndex(3 + $endIndex);
                $range = "{$columnName}{$row}:{$endColumnName}{$row}";

                if ($endIndex > $index) {
                    $sheet->mergeCells($range);
                    $sheet->setCellValue("{$columnName}{$row}", 'ยกเว้น');
                } else {
                    // ยกเว้นเพียงวันเดียว ใช้พื้นสีเทาโดยไม่ใส่ตัวอักษร ย
                    $sheet->setCellValue("{$columnName}{$row}", '');
                }

                $sheet->getStyle($range)
                    ->applyFromArray($this->exemptedRangeStyle());

                $index = $endIndex + 1;
                continue;
            }

            $sheet->setCellValue(
                "{$columnName}{$row}",
                $this->statusSymbol($status)
            );

            $sheet->getStyle("{$columnName}{$row}")
                ->applyFromArray($this->statusCellStyle($status));

            $index++;
        }

        return 3 + $count;
    }

    private function statusSymbol(?string $status): string
    {
        return match ($status) {
            'present' => '✓',
            'late' => 'ส',
            'personal_leave' => 'ก',
            'sick_leave' => 'ป',
            'absent' => '×',
            'exempted' => '',
            default => '-',
        };
    }

    private function statusCellStyle(?string $status): array
    {
        [$fontColor, $fillColor] = match ($status) {
            'present' => ['047857', 'ECFDF5'],
            'late' => ['B45309', 'FFFBEB'],
            'personal_leave' => ['1D4ED8', 'EFF6FF'],
            'sick_leave' => ['0E7490', 'ECFEFF'],
            'absent' => ['BE123C', 'FFF1F2'],
            default => ['94A3B8', 'F8FAFC'],
        };

        $font = [
            'bold' => true,
            'color' => ['rgb' => $fontColor],
        ];

        /*
         * TH Sarabun / Garuda บางเครื่องไม่มี glyph ✓
         * กำหนดเฉพาะช่อง "มา" เป็น Segoe UI Symbol ซึ่งมีใน Windows/Excel
         */
        if ($status === 'present') {
            $font['name'] = 'Segoe UI Symbol';
            $font['size'] = 10;
        }

        return [
            'font' => $font,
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

    private function exemptedRangeStyle(): array
    {
        return [
            'font' => [
                'bold' => true,
                'italic' => true,
                'color' => ['rgb' => '64748B'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => 'E2E8F0'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
            'borders' => $this->thinBorders('CBD5E1'),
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

    private function safeSheetTitle(string $title): string
    {
        $title = preg_replace('/[\\\\\/\?\*\[\]:]+/u', '-', trim($title));
        $title = $title ?: 'รายเดือน';

        return mb_substr($title, 0, 31);
    }

    private function exportFileName(array $dataset, string $extension): string
    {
        $groupCode = $dataset['group']['group_code']
            ?? $dataset['group']['id']
            ?? 'group';

        $termNo = $dataset['term']['term_no']
            ?? $dataset['term']['term']
            ?? 'term';

        $yearLabel = $dataset['term']['label'] ?? '';
        preg_match('/(25\d{2})/u', $yearLabel, $matches);
        $year = $matches[1] ?? ($dataset['term']['academic_year_id'] ?? 'year');

        $safeGroupCode = preg_replace('/[^A-Za-z0-9_-]+/', '-', (string) $groupCode);
        $safeGroupCode = trim($safeGroupCode ?: 'group', '-');

        return "morning-assembly-report-{$safeGroupCode}-term-{$termNo}-{$year}.{$extension}";
    }
}
