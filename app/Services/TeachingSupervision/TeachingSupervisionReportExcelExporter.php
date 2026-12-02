<?php

namespace App\Services\TeachingSupervision;

use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TeachingSupervisionReportExcelExporter
{
    public function download(array $report): StreamedResponse
    {
        $spreadsheet = new Spreadsheet();

        $summarySheet = $spreadsheet->getActiveSheet();
        $summarySheet->setTitle('สรุปคะแนน');
        $evaluatorSheet = $spreadsheet->createSheet();
        $evaluatorSheet->setTitle('คะแนนรายกรรมการ');
        $itemSheet = $spreadsheet->createSheet();
        $itemSheet->setTitle('คะแนนรายข้อ');

        $this->writeSummarySheet($summarySheet, $report);
        $this->writeEvaluatorSheet($evaluatorSheet, $report);
        $this->writeItemSheet($itemSheet, $report);

        $spreadsheet->setActiveSheetIndex(0);

        $cycleName = (string) ($report['selected_cycle']['name'] ?? 'ไม่ระบุรอบ');
        $date = now(config('app.timezone', 'Asia/Bangkok'))->format('Y-m-d');
        $filename = $this->sanitizeFilename("รายงานผลการนิเทศ_{$cycleName}_{$date}.xlsx");

        return response()->streamDownload(
            function () use ($spreadsheet) {
                try {
                    $writer = new Xlsx($spreadsheet);
                    $writer->save('php://output');
                } finally {
                    $spreadsheet->disconnectWorksheets();
                }
            },
            $filename,
            [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'Cache-Control' => 'private, no-store, max-age=0',
            ]
        );
    }

    private function writeSummarySheet($sheet, array $report): void
    {
        $headers = [
            'ลำดับ',
            'ครูผู้รับการนิเทศ',
            'แผนก',
            'ตำแหน่ง',
            'ชุดกรรมการ',
            'ส่งแล้ว/ทั้งหมด',
            'คะแนน',
            'สถานะ',
        ];

        $this->writeHeaders($sheet, $headers);

        $rowNumber = 2;
        foreach (($report['rows'] ?? []) as $index => $row) {
            $sheet->setCellValue("A{$rowNumber}", $index + 1);
            $sheet->setCellValue("B{$rowNumber}", $row['teacher']['full_name'] ?? '');
            $sheet->setCellValue(
                "C{$rowNumber}",
                $row['teacher']['department_short_name']
                    ?? $row['teacher']['department_name']
                    ?? ''
            );
            $sheet->setCellValue("D{$rowNumber}", $row['teacher']['position_label'] ?? '');
            $sheet->setCellValue("E{$rowNumber}", $row['team']['name'] ?? '');
            $sheet->setCellValue(
                "F{$rowNumber}",
                sprintf(
                    '%d/%d',
                    (int) ($row['submitted_evaluations_count'] ?? 0),
                    (int) ($row['eligible_evaluators_count'] ?? 0)
                )
            );

            if (($row['score'] ?? null) !== null) {
                $sheet->setCellValueExplicit(
                    "G{$rowNumber}",
                    (float) $row['score'],
                    DataType::TYPE_NUMERIC
                );
                $sheet->getStyle("G{$rowNumber}")
                    ->getNumberFormat()
                    ->setFormatCode('0.00');
            } else {
                $sheet->setCellValue("G{$rowNumber}", '–');
            }

            $sheet->setCellValue(
                "H{$rowNumber}",
                $row['score_status_label'] ?? ''
            );

            if (($row['score_status'] ?? '') === 'provisional') {
                $this->fillRow($sheet, $rowNumber, 'FFF2CC', 8);
            } elseif (($row['score_status'] ?? '') === 'complete') {
                $this->fillRow($sheet, $rowNumber, 'E2F0D9', 8);
            }

            $rowNumber++;
        }

        // Sheet นี้มี 1 แถวต่อครูอยู่แล้ว จึงไม่มีข้อมูลระดับ parent ที่ซ้ำให้ merge
        $lastRow = max(1, $rowNumber - 1);
        $this->finishSheet($sheet, 'A1:H1', 8, $lastRow, true);
    }

    private function writeEvaluatorSheet($sheet, array $report): void
    {
        $headers = [
            'ครู',
            'แผนก',
            'ตำแหน่ง',
            'ชุดกรรมการ',
            'กรรมการ',
            'หน้าที่',
            'สถานะ',
            'คะแนนดิบ',
            'คะแนนเต็ม 50',
            'ตัวหาร',
            'คะแนนแปลง',
            'วันที่ส่ง',
        ];

        $this->writeHeaders($sheet, $headers);

        $rowNumber = 2;
        foreach (($report['rows'] ?? []) as $row) {
            $teacherStartRow = $rowNumber;

            foreach (($row['evaluators'] ?? []) as $evaluator) {
                $sheet->setCellValue("A{$rowNumber}", $row['teacher']['full_name'] ?? '');
                $sheet->setCellValue(
                    "B{$rowNumber}",
                    $row['teacher']['department_short_name']
                        ?? $row['teacher']['department_name']
                        ?? ''
                );
                $sheet->setCellValue("C{$rowNumber}", $row['teacher']['position_label'] ?? '');
                $sheet->setCellValue("D{$rowNumber}", $row['team']['name'] ?? '');
                $sheet->setCellValue("E{$rowNumber}", $evaluator['name'] ?? '');
                $sheet->setCellValue("F{$rowNumber}", $evaluator['role_label'] ?? '');
                $statusText = $evaluator['status_label'] ?? '';
                if (! empty($evaluator['data_warning'])) {
                    $statusText .= ' · '.$evaluator['data_warning'];
                }
                $sheet->setCellValue("G{$rowNumber}", $statusText);

                $this->writeNumericOrDash($sheet, "H{$rowNumber}", $evaluator['raw_score'] ?? null, '0.00');
                $this->writeNumericOrDash($sheet, "I{$rowNumber}", $evaluator['full_score'] ?? 50, '0.00');
                $this->writeNumericOrDash($sheet, "J{$rowNumber}", $evaluator['divisor'] ?? null, '0.00');
                $this->writeNumericOrDash($sheet, "K{$rowNumber}", $evaluator['converted_score'] ?? null, '0.00');
                $sheet->setCellValue(
                    "L{$rowNumber}",
                    $this->dateTimeLabel($evaluator['submitted_at'] ?? null)
                );

                $rowNumber++;
            }

            $teacherEndRow = $rowNumber - 1;
            if ($teacherEndRow >= $teacherStartRow) {
                // ข้อมูลระดับครูซ้ำทุกแถวของกรรมการคนเดียวกัน ให้แสดงเป็นกลุ่มเดียว
                foreach (['A', 'B', 'C', 'D', 'I', 'J'] as $column) {
                    $this->mergeVertical($sheet, $column, $teacherStartRow, $teacherEndRow);
                }

                $this->alignMergedRange($sheet, "A{$teacherStartRow}:A{$teacherEndRow}", Alignment::HORIZONTAL_LEFT);
                foreach (['B', 'C', 'D', 'I', 'J'] as $column) {
                    $this->alignMergedRange(
                        $sheet,
                        "{$column}{$teacherStartRow}:{$column}{$teacherEndRow}",
                        Alignment::HORIZONTAL_CENTER
                    );
                }
            }
        }

        $lastRow = max(1, $rowNumber - 1);
        // Merge cell กับ Auto Filter/Sort ของ Excel ทำงานร่วมกันไม่ดี จึงไม่ใส่ filter ใน sheet รายละเอียด
        $this->finishSheet($sheet, 'A1:L1', 12, $lastRow, false);
    }

    private function writeItemSheet($sheet, array $report): void
    {
        $headers = [
            'ครู',
            'กรรมการ',
            'หมวด',
            'ข้อ',
            'รายการประเมิน',
            'คะแนน',
            'หมายเหตุ',
        ];

        $this->writeHeaders($sheet, $headers);

        $rowNumber = 2;
        foreach (($report['rows'] ?? []) as $row) {
            $teacherStartRow = $rowNumber;

            foreach (($row['evaluators'] ?? []) as $evaluator) {
                if (($evaluator['status'] ?? '') !== 'submitted') {
                    continue;
                }

                $items = $evaluator['score_items'] ?? [];
                if ($items === []) {
                    continue;
                }

                $evaluatorStartRow = $rowNumber;
                $sectionStartRow = null;
                $currentSection = null;

                foreach ($items as $item) {
                    $sectionTitle = (string) ($item['section_title'] ?? '');

                    if ($sectionStartRow === null) {
                        $sectionStartRow = $rowNumber;
                        $currentSection = $sectionTitle;
                    } elseif ($sectionTitle !== $currentSection) {
                        $this->mergeVertical($sheet, 'C', $sectionStartRow, $rowNumber - 1);
                        $this->alignMergedRange(
                            $sheet,
                            "C{$sectionStartRow}:C".($rowNumber - 1),
                            Alignment::HORIZONTAL_LEFT
                        );
                        $sectionStartRow = $rowNumber;
                        $currentSection = $sectionTitle;
                    }

                    $sheet->setCellValue("A{$rowNumber}", $row['teacher']['full_name'] ?? '');
                    $sheet->setCellValue("B{$rowNumber}", $evaluator['name'] ?? '');
                    $sheet->setCellValue("C{$rowNumber}", $sectionTitle);
                    $sheet->setCellValue("D{$rowNumber}", $item['item_no'] ?? '');
                    $sheet->setCellValue("E{$rowNumber}", $item['description'] ?? '');
                    $this->writeNumericOrDash($sheet, "F{$rowNumber}", $item['score'] ?? null, '0.00');
                    $sheet->setCellValue("G{$rowNumber}", $item['note'] ?? '');

                    $rowNumber++;
                }

                if ($sectionStartRow !== null) {
                    $this->mergeVertical($sheet, 'C', $sectionStartRow, $rowNumber - 1);
                    $this->alignMergedRange(
                        $sheet,
                        "C{$sectionStartRow}:C".($rowNumber - 1),
                        Alignment::HORIZONTAL_LEFT
                    );
                }

                $evaluatorEndRow = $rowNumber - 1;
                $this->mergeVertical($sheet, 'B', $evaluatorStartRow, $evaluatorEndRow);
                $this->alignMergedRange(
                    $sheet,
                    "B{$evaluatorStartRow}:B{$evaluatorEndRow}",
                    Alignment::HORIZONTAL_LEFT
                );
            }

            $teacherEndRow = $rowNumber - 1;
            if ($teacherEndRow >= $teacherStartRow) {
                $this->mergeVertical($sheet, 'A', $teacherStartRow, $teacherEndRow);
                $this->alignMergedRange(
                    $sheet,
                    "A{$teacherStartRow}:A{$teacherEndRow}",
                    Alignment::HORIZONTAL_LEFT
                );
            }
        }

        $lastRow = max(1, $rowNumber - 1);
        $this->finishSheet($sheet, 'A1:G1', 7, $lastRow, false);
    }

    private function writeHeaders($sheet, array $headers): void
    {
        foreach ($headers as $index => $header) {
            $column = $this->columnLetter($index + 1);
            $sheet->setCellValue("{$column}1", $header);
        }

        $lastColumn = $this->columnLetter(count($headers));
        $sheet->getStyle("A1:{$lastColumn}1")->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['rgb' => '1F2937'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => 'DCE6F1'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
            'borders' => [
                'bottom' => [
                    'borderStyle' => Border::BORDER_THIN,
                    'color' => ['rgb' => 'CBD5E1'],
                ],
            ],
        ]);
    }

    private function finishSheet(
        $sheet,
        string $filterRange,
        int $columnCount,
        int $lastRow,
        bool $useAutoFilter
    ): void {
        $sheet->freezePane('A2');

        if ($useAutoFilter) {
            $sheet->setAutoFilter($filterRange);
        }

        $sheet->getDefaultRowDimension()->setRowHeight(20);
        $sheet->getStyle($sheet->calculateWorksheetDimension())
            ->getAlignment()
            ->setVertical(Alignment::VERTICAL_TOP)
            ->setWrapText(true);

        for ($column = 1; $column <= $columnCount; $column++) {
            $sheet->getColumnDimension($this->columnLetter($column))->setAutoSize(true);
        }

        $this->applyTableBorders($sheet, $columnCount, $lastRow);
    }

    private function mergeVertical(
        $sheet,
        string $column,
        int $startRow,
        int $endRow
    ): void {
        if ($endRow <= $startRow) {
            return;
        }

        $sheet->mergeCells("{$column}{$startRow}:{$column}{$endRow}");
    }

    private function alignMergedRange(
        $sheet,
        string $range,
        string $horizontal
    ): void {
        $sheet->getStyle($range)
            ->getAlignment()
            ->setVertical(Alignment::VERTICAL_CENTER)
            ->setHorizontal($horizontal)
            ->setWrapText(true);
    }

    private function applyTableBorders(
        $sheet,
        int $columnCount,
        int $lastRow
    ): void {
        $lastColumn = $this->columnLetter($columnCount);
        $lastRow = max(1, $lastRow);

        $sheet->getStyle("A1:{$lastColumn}{$lastRow}")
            ->getBorders()
            ->getAllBorders()
            ->setBorderStyle(Border::BORDER_THIN)
            ->getColor()
            ->setRGB('B7C3D0');
    }

    private function writeNumericOrDash(
        $sheet,
        string $cell,
        mixed $value,
        string $formatCode
    ): void {
        if ($value === null || $value === '') {
            $sheet->setCellValue($cell, '–');
            return;
        }

        $sheet->setCellValueExplicit($cell, (float) $value, DataType::TYPE_NUMERIC);
        $sheet->getStyle($cell)->getNumberFormat()->setFormatCode($formatCode);
    }

    private function fillRow($sheet, int $row, string $rgb, int $columnCount): void
    {
        $lastColumn = $this->columnLetter($columnCount);
        $sheet->getStyle("A{$row}:{$lastColumn}{$row}")
            ->getFill()
            ->setFillType(Fill::FILL_SOLID)
            ->getStartColor()
            ->setRGB($rgb);
    }

    private function dateTimeLabel(?string $value): string
    {
        if (! $value) {
            return '';
        }

        try {
            return \Carbon\Carbon::parse($value)
                ->timezone(config('app.timezone', 'Asia/Bangkok'))
                ->format('d/m/Y H:i');
        } catch (\Throwable) {
            return (string) $value;
        }
    }

    private function sanitizeFilename(string $filename): string
    {
        $filename = preg_replace('~[\\\\/:*?"<>|]+~u', '-', $filename) ?: 'report.xlsx';

        return trim($filename, " .\t\n\r\0\x0B");
    }

    private function columnLetter(int $number): string
    {
        $letters = '';

        while ($number > 0) {
            $number--;
            $letters = chr(65 + ($number % 26)).$letters;
            $number = intdiv($number, 26);
        }

        return $letters;
    }
}
