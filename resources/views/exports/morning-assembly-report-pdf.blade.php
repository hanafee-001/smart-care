<!DOCTYPE html>
<html lang="th">
<head>
    <meta charset="utf-8">
    <style>
        @page {
            margin: 6mm 6mm 10mm 6mm;
        }

        body {
            font-family: garuda, sans-serif;
            color: #0f172a;
            font-size: 7.2pt;
        }

        .report-page {
            page-break-after: always;
        }

        .report-page:last-child {
            page-break-after: auto;
        }

        .title {
            text-align: center;
            font-size: 14pt;
            font-weight: bold;
            margin: 0 0 1.5mm 0;
        }

        .subtitle {
            text-align: center;
            font-size: 9pt;
            font-weight: bold;
            color: #334155;
            margin: 0 0 1mm 0;
        }

        .meta {
            text-align: center;
            font-size: 7.2pt;
            color: #64748b;
            margin: 0 0 3mm 0;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
        }

        thead {
            display: table-header-group;
        }

        th,
        td {
            border: 0.25mm solid #cbd5e1;
            padding: 1mm 0.45mm;
            vertical-align: middle;
        }

        th {
            background: #2563eb;
            color: #ffffff;
            text-align: center;
            font-weight: bold;
            line-height: 1.12;
        }

        th.day {
            background: #3b82f6;
            font-size: 6pt;
        }

        th.summary {
            background: #6d28d9;
            font-size: 6.1pt;
        }

        td.code {
            width: 10%;
            text-align: center;
            font-size: 7pt;
            font-weight: bold;
        }

        td.name {
            width: 23%;
            text-align: left;
            font-size: 7.6pt;
            font-weight: bold;
            white-space: nowrap;
            overflow: hidden;
        }

        td.status,
        td.summary-value {
            text-align: center;
            font-weight: bold;
            font-size: 7pt;
        }

        td.status.present { background: #ecfdf5; color: #047857; }
        td.status.late { background: #fffbeb; color: #b45309; }
        td.status.personal_leave { background: #eff6ff; color: #1d4ed8; }
        td.status.sick_leave { background: #ecfeff; color: #0e7490; }
        td.status.absent { background: #fff1f2; color: #be123c; }
        td.status.none { background: #f8fafc; color: #94a3b8; }

        /*
         * ยกเว้นไม่ใช้ตัวอักษร "ย" ซ้ำทุกวัน
         * ช่วงต่อเนื่องจะ merge cell และใช้พื้นสีเทาแบบ muted แทน
         */
        td.exempted-range {
            background: #e2e8f0;
            color: #64748b;
            font-style: italic;
            text-align: center;
            font-weight: bold;
        }

        /* mPDF/Garuda บางชุดไม่มี glyph ✓ จึงใช้ DejaVu Sans เฉพาะสัญลักษณ์นี้ */
        .check-symbol {
            font-family: dejavusans, sans-serif;
            font-size: 8pt;
            font-weight: bold;
        }

        tbody tr:nth-child(even) td.code,
        tbody tr:nth-child(even) td.name,
        tbody tr:nth-child(even) td.summary-value {
            background: #f8fafc;
        }

        .legend {
            margin-top: 2.5mm;
            padding: 1.8mm 2mm;
            border: 0.25mm solid #cbd5e1;
            background: #f8fafc;
            color: #475569;
            font-size: 6.8pt;
        }

        .note {
            margin-top: 1.2mm;
            color: #64748b;
            font-size: 6.5pt;
        }
    </style>
</head>
<body>
@php
    $groupLabel = $dataset['group']['short_name_th']
        ?? $dataset['group']['name_th']
        ?? '-';

    $students = $dataset['students'] ?? [];
    $summaryColumns = $dataset['summary_columns'] ?? [];
@endphp

@forelse($months as $month)
    @php
        $monthKey = $month['key'] ?? '';
        $weekGroups = $month['week_groups'] ?? [];
        $flatColumns = collect($weekGroups)
            ->flatMap(fn ($week) => $week['columns'] ?? [])
            ->values()
            ->all();
    @endphp

    <section class="report-page">
        <div class="title">รายงานสรุปการเข้าแถวหน้าเสาธง</div>
        <div class="subtitle">
            {{ $dataset['term']['label'] ?? '-' }}
            | กลุ่มเรียน {{ $groupLabel }}
            | เดือน {{ $month['label'] ?? '-' }}
        </div>
        <div class="meta">
            นักเรียน/นักศึกษา {{ count($students) }} คน
            | ข้อมูลในระบบถึงวันที่ {{ $dataset['summary_until_date'] ?? '-' }}
        </div>

        <table>
            <thead>
                <tr>
                    <th rowspan="2" style="width:10%;">รหัส</th>
                    <th rowspan="2" style="width:23%;">ชื่อ-สกุล</th>

                    @foreach($weekGroups as $week)
                        <th colspan="{{ count($week['columns'] ?? []) }}">
                            {{ $week['week_no'] ?? '' }}
                        </th>
                    @endforeach

                    @foreach($summaryColumns as $column)
                        <th rowspan="2" class="summary">
                            {{ $column['label'] ?? $column['key'] ?? '' }}
                        </th>
                    @endforeach
                </tr>
                <tr>
                    @foreach($weekGroups as $week)
                        @foreach(($week['columns'] ?? []) as $column)
                            <th class="day">
                                {{ $column['day_label'] ?? '' }}<br>
                                {{ $column['date_label'] ?? '' }}
                            </th>
                        @endforeach
                    @endforeach
                </tr>
            </thead>
            <tbody>
                @forelse($students as $student)
                    <tr>
                        <td class="code">{{ $student['student_code'] ?? '-' }}</td>
                        <td class="name">{{ $student['full_name'] ?? '-' }}</td>

                        @php $columnIndex = 0; @endphp

                        @while($columnIndex < count($flatColumns))
                            @php
                                $column = $flatColumns[$columnIndex];
                                $cell = $student['records'][$column['date']] ?? null;
                                $status = $cell['status'] ?? null;
                            @endphp

                            @if($status === 'exempted')
                                @php
                                    $endIndex = $columnIndex;

                                    while ($endIndex + 1 < count($flatColumns)) {
                                        $nextColumn = $flatColumns[$endIndex + 1];
                                        $nextCell = $student['records'][$nextColumn['date']] ?? null;
                                        $nextStatus = $nextCell['status'] ?? null;

                                        if ($nextStatus !== 'exempted') {
                                            break;
                                        }

                                        $endIndex++;
                                    }

                                    $span = $endIndex - $columnIndex + 1;
                                @endphp

                                <td colspan="{{ $span }}" class="exempted-range">
                                    @if($span > 1)
                                        ยกเว้น
                                    @endif
                                </td>

                                @php $columnIndex = $endIndex + 1; @endphp
                            @else
                                @php
                                    $statusClass = $status ?: 'none';
                                @endphp

                                <td class="status {{ $statusClass }}">
                                    @if($status === 'present')
                                        <span class="check-symbol">&#10003;</span>
                                    @elseif($status === 'late')
                                        ส
                                    @elseif($status === 'personal_leave')
                                        ก
                                    @elseif($status === 'sick_leave')
                                        ป
                                    @elseif($status === 'absent')
                                        ×
                                    @else
                                        -
                                    @endif
                                </td>

                                @php $columnIndex++; @endphp
                            @endif
                        @endwhile

                        @php
                            $monthSummary = $student['monthly_summaries'][$monthKey] ?? [];
                        @endphp

                        @foreach($summaryColumns as $column)
                            @php
                                $key = $column['key'] ?? '';
                                $value = $monthSummary[$key] ?? 0;
                            @endphp
                            <td class="summary-value">
                                @if($key === 'attendance_percent')
                                    {{ number_format((float) $value, 1) }}%
                                @else
                                    {{ $value }}
                                @endif
                            </td>
                        @endforeach
                    </tr>
                @empty
                    <tr>
                        <td colspan="99" style="text-align:center; color:#64748b; padding:5mm;">
                            ไม่พบรายชื่อนักเรียน/นักศึกษาในกลุ่มเรียนนี้
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>

        <div class="legend">
            <strong>สัญลักษณ์:</strong>
            <span class="check-symbol">&#10003;</span> มา
            &nbsp; | &nbsp; ส สาย
            &nbsp; | &nbsp; ก ลากิจ
            &nbsp; | &nbsp; ป ลาป่วย
            &nbsp; | &nbsp; × ขาด
            &nbsp; | &nbsp; พื้นสีเทา = ยกเว้น
            &nbsp; | &nbsp; - ไม่มีข้อมูล
        </div>

        <div class="note">
            หมายเหตุ: “รวม” คือจำนวนวันที่ต้องเข้าแถวจริงในเดือนนั้น (ไม่รวมวันที่ได้รับการยกเว้น) และ % = (มา + สาย) ÷ รวม × 100
        </div>
    </section>
@empty
    <section class="report-page">
        <div class="title">รายงานสรุปการเข้าแถวหน้าเสาธง</div>
        <div class="subtitle">ไม่พบช่วงเดือนสำหรับสร้างรายงาน</div>
    </section>
@endforelse
</body>
</html>
