<?php

namespace App\Services\Attendance;

use App\Models\StudentGroup;

class AttendanceCalculationService
{
    public function attendanceStatuses(): array
    {
        return config('smartcare.attendance.statuses', []);
    }

    public function noneStatus(): array
    {
        return config('smartcare.attendance.none_status', []);
    }

    public function absenceWeights(): array
    {
        return collect($this->attendanceStatuses())
            ->mapWithKeys(function (array $meta, string $status) {
                return [$status => (float) ($meta['absence_weight'] ?? 0.0)];
            })
            ->filter(fn (float $weight) => $weight > 0)
            ->all();
    }

    public function absenceStatuses(): array
    {
        return array_keys($this->absenceWeights());
    }

    public function weight(?string $status): float
    {
        if (! $status) {
            return 0.0;
        }

        return (float) ($this->absenceWeights()[$status] ?? 0.0);
    }

    public function creditMultipliers(): array
    {
        return collect($this->attendanceStatuses())
            ->mapWithKeys(function (array $meta, string $status) {
                return [$status => (float) ($meta['credit_multiplier'] ?? 0.0)];
            })
            ->all();
    }

    public function creditMultiplier(?string $status): float
    {
        if (! $status) {
            return 0.0;
        }

        return (float) ($this->creditMultipliers()[$status] ?? 0.0);
    }

    public function statusLabel(?string $status): string
    {
        if (! $status) {
            return (string) ($this->noneStatus()['label'] ?? '-');
        }

        return (string) ($this->attendanceStatuses()[$status]['label'] ?? $status);
    }

    public function statusShortLabel(?string $status): string
    {
        if (! $status) {
            return (string) ($this->noneStatus()['short_label'] ?? '-');
        }

        return (string) ($this->attendanceStatuses()[$status]['short_label'] ?? $this->statusLabel($status));
    }

    public function statusSummaryLabel(string $status): string
    {
        return (string) ($this->attendanceStatuses()[$status]['summary_label'] ?? $this->statusShortLabel($status));
    }

    public function reportSymbol(?string $status): string
    {
        if (! $status) {
            return (string) ($this->noneStatus()['report_symbol'] ?? 'minus');
        }

        return (string) ($this->attendanceStatuses()[$status]['report_symbol'] ?? 'minus');
    }

    public function reportLegendItems(): array
    {
        $items = collect($this->attendanceStatuses())
            ->map(function (array $meta, string $status) {
                return [
                    'status' => $status,
                    'label' => (string) ($meta['label'] ?? $status),
                    'short_label' => (string) ($meta['short_label'] ?? $meta['label'] ?? $status),
                    'report_symbol' => (string) ($meta['report_symbol'] ?? 'minus'),
                    'credit_multiplier' => (float) ($meta['credit_multiplier'] ?? 0.0),
                ];
            })
            ->values()
            ->all();

        $none = $this->noneStatus();

        $items[] = [
            'status' => 'none',
            'label' => (string) ($none['label'] ?? '-'),
            'short_label' => (string) ($none['short_label'] ?? '-'),
            'report_symbol' => (string) ($none['report_symbol'] ?? 'minus'),
            'credit_multiplier' => null,
        ];

        return $items;
    }

    public function summaryColumns(): array
    {
        $columns = collect($this->attendanceStatuses())
            ->map(function (array $meta, string $status) {
                return [
                    'key' => $status,
                    'label' => (string) ($meta['summary_label'] ?? $meta['short_label'] ?? $meta['label'] ?? $status),
                ];
            })
            ->values()
            ->all();

        $columns[] = ['key' => 'earned_periods', 'label' => 'รวม'];
        $columns[] = ['key' => 'percent', 'label' => '%'];

        return $columns;
    }

    public function absenceScoreSql(string $column = 'attendance_status'): string
    {
        $cases = [];

        foreach ($this->absenceWeights() as $status => $weight) {
            $safeStatus = str_replace("'", "''", $status);
            $cases[] = "WHEN '{$safeStatus}' THEN {$weight}";
        }

        return "
            CASE {$column}
                " . implode("\n", $cases) . "
                ELSE 0
            END
        ";
    }

    public function absenceScoreSumSql(string $column = 'attendance_status'): string
    {
        return "SUM(" . $this->absenceScoreSql($column) . ")";
    }

    public function reportWeeksForGroup(StudentGroup $group): int
    {
        $weeksByLevel = config('smartcare.attendance.report_weeks_by_education_level', []);
        $defaultWeeks = (int) config('smartcare.attendance.default_report_weeks');

        return (int) ($weeksByLevel[$group->education_level_id] ?? $defaultWeeks);
    }

    public function reportCredit(?string $status, int $periodCount): ?float
    {
        if (! $status) {
            return null;
        }

        return $periodCount * $this->creditMultiplier($status);
    }
}
