<!DOCTYPE html>
<html lang="th">
<head>
    <meta charset="UTF-8">
    <title>รายงานการเข้าเรียนรายวิชา</title>
    <style>
        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            font-family: "garuda", sans-serif;
            font-size: 6pt;
            color: #1e293b;
        }

        .report-block {
            width: 100%;
        }

        .header {
            margin-bottom: 2mm;
        }

        .header-title {
            margin: 0;
            text-align: center;
            font-size: 10.5pt;
            font-weight: bold;
            color: #312e81;
        }

        .header-subtitle {
            margin-top: 0.7mm;
            text-align: center;
            font-size: 6.8pt;
            color: #475569;
        }

        .meta-table {
            width: 100%;
            margin-top: 1.5mm;
            border-collapse: collapse;
        }

        .meta-table td {
            padding: 0.7mm 1mm;
            border: 0.18mm solid #c4b5fd;
            background: #f5f3ff;
            font-size: 6.2pt;
        }

        .meta-label {
            font-weight: bold;
            color: #5b21b6;
        }

        .legend {
            margin: 1.5mm 0;
            padding: 0.9mm 1.2mm;
            border: 0.18mm solid #e2e8f0;
            background: #f8fafc;
            font-size: 5.8pt;
        }

        .legend-item {
            display: inline-block;
            margin-right: 2.5mm;
            white-space: nowrap;
        }

        .symbol-glyph {
            font-family: "dejavusanscondensed", sans-serif;
            font-size: 6.5pt;
            font-weight: bold;
            line-height: 1;
        }

        .symbol-text {
            font-family: "garuda", sans-serif;
            font-size: 6pt;
            font-weight: bold;
            line-height: 1;
        }

        table.report {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            page-break-inside: auto;
            font-size: 5.4pt;
        }

        table.report thead {
            display: table-header-group;
        }

        table.report tr {
            page-break-inside: avoid;
            page-break-after: auto;
        }

        table.report th,
        table.report td {
            border: 0.15mm solid #cbd5e1;
            padding: 0.35mm 0.18mm;
            overflow: hidden;
        }

        table.report th {
            text-align: center;
            vertical-align: middle;
            font-weight: bold;
        }

        .head-main {
            background: #5b21b6;
            color: #ffffff;
        }

        .head-week {
            background: #ede9fe;
            color: #5b21b6;
            font-family: "dejavusanscondensed", "garuda", sans-serif;
            font-size: 5.6pt;
            padding: 0.45mm 0.1mm !important;
        }

        .head-date {
            height: 14mm;
            background: #f5f3ff;
            color: #475569;
            font-size: 4.4pt;
            line-height: 1;
            white-space: nowrap;
            text-rotate: 90;
            padding: 0.3mm 0.1mm !important;
        }

        .student-code {
            text-align: center;
            white-space: nowrap;
        }

        .student-name {
            text-align: left;
            white-space: nowrap;
        }

        /* เพิ่มเฉพาะขนาดตัวอักษรข้อมูลนักเรียน โดยไม่กระทบหัวตาราง */
        table.report tbody td.student-code {
            font-size: 6pt;
            line-height: 1.15;
            vertical-align: middle;
        }

        table.report tbody td.student-name {
            font-size: 6.2pt;
            line-height: 1.15;
            vertical-align: middle;
        }

        .attendance-column {
            text-align: center;
        }

        .summary-column {
            text-align: center;
            background: #fafafa;
            font-weight: bold;
            font-size: 5.1pt;
        }

        /* หัวตารางสรุปต้องคงพื้นหลังม่วงและตัวอักษรสีขาว
           ไม่ให้ style ของ td.summary-column ทับ head-main */
        table.report thead th.summary-column {
            background: #5b21b6;
            color: #ffffff;
            font-size: 5.2pt;
            line-height: 1.05;
            white-space: nowrap;
            padding: 0.35mm 0.08mm;
            vertical-align: middle;
        }

        tbody tr:nth-child(even) td.student-code,
        tbody tr:nth-child(even) td.student-name,
        tbody tr:nth-child(even) td.summary-column {
            background: #f8fafc;
        }

        .status-present {
            background: #ecfdf5;
            color: #047857;
            font-weight: bold;
        }

        .status-late {
            background: #fffbeb;
            color: #b45309;
            font-weight: bold;
        }

        .status-personal_leave {
            background: #eff6ff;
            color: #1d4ed8;
            font-weight: bold;
        }

        .status-sick_leave {
            background: #ecfeff;
            color: #0e7490;
            font-weight: bold;
        }

        .status-absent {
            background: #fff1f2;
            color: #be123c;
            font-weight: bold;
        }

        .status-none {
            background: #f8fafc;
            color: #94a3b8;
            font-weight: bold;
        }

        .empty-row {
            padding: 4mm !important;
            text-align: center;
            color: #64748b;
            font-style: italic;
        }
    </style>
</head>
<body>
@php
    $sectionIndex = 0;

    $symbolForStatus = static function ($status) {
        return match ($status) {
            'present', 'late' => [
                'html' => '&#10003;',
                'class' => 'symbol-glyph',
            ],
            'personal_leave' => [
                'html' => 'ก',
                'class' => 'symbol-text',
            ],
            'sick_leave' => [
                'html' => 'ป',
                'class' => 'symbol-text',
            ],
            'absent' => [
                'html' => '&#10005;',
                'class' => 'symbol-glyph',
            ],
            default => [
                'html' => '-',
                'class' => 'symbol-text',
            ],
        };
    };
@endphp

@foreach ($dataset['subjects'] as $subjectBundle)
    @php
        $subject = $subjectBundle['overview'];
    @endphp

    @foreach ($subjectBundle['groups'] as $groupBundle)
        @php
            $report = $groupBundle['report'];
            $weeks = $report['weeks'] ?? [];
            $attendanceColumns = collect($weeks)
                ->flatMap(fn ($week) => $week['columns'] ?? [])
                ->values()
                ->all();
            $summaryColumns = $report['summary_columns'] ?? [];
            $students = $report['students'] ?? [];

            $attendanceColumnCount = max(1, count($attendanceColumns));
            $attendanceColumnWidth = max(
                3.8,
                min(5.2, 182 / $attendanceColumnCount)
            );
        @endphp

        @if ($sectionIndex > 0)
            <pagebreak />
        @endif

        <div class="report-block">
            <div class="header">
                <h1 class="header-title">
                    รายงานการเข้าเรียนรายวิชา
                    {{ $subject['subject_code'] ?? '' }}
                    {{ $subject['name_th'] ?? '' }}
                </h1>

                <div class="header-subtitle">
                    {{ $dataset['term']['label'] ?? '-' }}
                </div>

                <table class="meta-table">
                    <tr>
                        <td>
                            <span class="meta-label">กลุ่มเรียน:</span>
                            {{ $report['group']['short_name_th']
                                ?? $groupBundle['overview']['label']
                                ?? $report['group']['name_th']
                                ?? '-' }}
                        </td>
                        <td>
                            <span class="meta-label">จำนวน:</span>
                            {{ count($students) }} คน
                        </td>
                        <td>
                            <span class="meta-label">สัปดาห์:</span>
                            @if (count($weeks) > 0)
                                {{ $weeks[0]['week_no'] ?? '-' }}
                                -
                                {{ $weeks[count($weeks) - 1]['week_no'] ?? '-' }}
                            @else
                                -
                            @endif
                        </td>
                    </tr>
                </table>

                <div class="legend">
                    <strong>สัญลักษณ์:</strong>
                    @foreach (($report['legend_items'] ?? []) as $legendItem)
                        @php
                            $legendStatus = ($legendItem['status'] ?? null) === 'none'
                                ? null
                                : ($legendItem['status'] ?? null);
                            $legendSymbol = $symbolForStatus($legendStatus);
                        @endphp

                        <span class="legend-item">
                            <span class="{{ $legendSymbol['class'] }}">
                                {!! $legendSymbol['html'] !!}
                            </span>
                            {{ $legendItem['label'] ?? '' }}
                        </span>
                    @endforeach
                </div>
            </div>

            <table class="report">
                <colgroup>
                    <col style="width: 18mm;">
                    <col style="width: 38mm;">

                    @foreach ($attendanceColumns as $column)
                        <col style="width: {{ number_format($attendanceColumnWidth, 2, '.', '') }}mm;">
                    @endforeach

                    @foreach ($summaryColumns as $summaryColumn)
                        <col style="width: {{ ($summaryColumn['key'] ?? '') === 'percent' ? '7' : '5.7' }}mm;">
                    @endforeach
                </colgroup>

                <thead>
                    <tr>
                        <th rowspan="2" class="head-main student-code">
                            รหัส
                        </th>
                        <th rowspan="2" class="head-main student-name">
                            ชื่อ-สกุล
                        </th>

                        @foreach ($weeks as $week)
                            <th
                                colspan="{{ max(1, count($week['columns'] ?? [])) }}"
                                class="head-week"
                                title="สัปดาห์ที่ {{ $week['week_no'] ?? '' }}"
                            >
                                {{ $week['week_no'] ?? '' }}
                            </th>
                        @endforeach

                        @foreach ($summaryColumns as $summaryColumn)
                            <th rowspan="2" class="head-main summary-column">
                                {{ $summaryColumn['label'] ?? $summaryColumn['key'] }}
                            </th>
                        @endforeach
                    </tr>

                    <tr>
                        @foreach ($attendanceColumns as $column)
                            <th class="head-date attendance-column">
                                {{ $column['day_label'] ?? '' }}
                                {{ $column['date_label'] ?? '' }}
                            </th>
                        @endforeach
                    </tr>
                </thead>

                <tbody>
                    @forelse ($students as $student)
                        <tr>
                            <td class="student-code">
                                {{ $student['student_code'] ?? '-' }}
                            </td>
                            <td class="student-name">
                                {{ $student['full_name'] ?? '-' }}
                            </td>

                            @foreach ($attendanceColumns as $column)
                                @php
                                    $record = $student['records'][$column['key']] ?? null;
                                    $status = $record['status'] ?? null;
                                    $statusClass = $status ?: 'none';
                                    $statusSymbol = $symbolForStatus($status);
                                @endphp

                                <td class="attendance-column status-{{ $statusClass }}">
                                    <span class="{{ $statusSymbol['class'] }}">
                                        {!! $statusSymbol['html'] !!}
                                    </span>
                                </td>
                            @endforeach

                            @foreach ($summaryColumns as $summaryColumn)
                                @php
                                    $summaryKey = $summaryColumn['key'];
                                    $summaryValue = $student['summary'][$summaryKey] ?? 0;
                                @endphp

                                <td class="summary-column">
                                    {{ $summaryValue }}{{ $summaryKey === 'percent' ? '%' : '' }}
                                </td>
                            @endforeach
                        </tr>
                    @empty
                        <tr>
                            <td
                                colspan="{{ 2 + count($attendanceColumns) + count($summaryColumns) }}"
                                class="empty-row"
                            >
                                ไม่พบรายชื่อนักเรียน/นักศึกษาในรายวิชาและกลุ่มเรียนนี้
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        @php
            $sectionIndex++;
        @endphp
    @endforeach
@endforeach
</body>
</html>
