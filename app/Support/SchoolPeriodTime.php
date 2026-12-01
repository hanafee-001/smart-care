<?php

namespace App\Support;

use App\Models\AcademicTerm;
use Carbon\Carbon;

class SchoolPeriodTime
{
    public const DEFAULT_PERIOD_START_TIME = '08:30';
    public const DEFAULT_PERIOD_DURATION_MINUTES = 60;
    public const DEFAULT_MAX_PERIODS = 8;
    public const DEFAULT_LUNCH_BREAK_AFTER_PERIOD = 4;

    public static function periodRanges(?AcademicTerm $term = null): array
    {
        $startMinutes = self::termPeriodStartMinutes($term);
        $durationMinutes = self::termPeriodDurationMinutes($term);

        $ranges = [];
        $cursor = $startMinutes;

        for ($period = 1; $period <= self::DEFAULT_MAX_PERIODS; $period++) {
            if ($period === self::DEFAULT_LUNCH_BREAK_AFTER_PERIOD + 1) {
                $cursor += $durationMinutes;
            }

            $ranges[] = [
                'period' => $period,
                'start' => $cursor,
                'end' => $cursor + $durationMinutes,
            ];

            $cursor += $durationMinutes;
        }

        return $ranges;
    }

    public static function periodStartTimes(?AcademicTerm $term = null): array
    {
        return collect(self::periodRanges($term))
            ->pluck('start', 'period')
            ->all();
    }

    public static function currentPeriodNumber(
        Carbon|string|null $dateTime = null,
        ?AcademicTerm $term = null
    ): ?int {
        $carbon = self::toCarbon($dateTime);
        $nowMinutes = self::carbonToMinutes($carbon);

        foreach (self::periodRanges($term) as $range) {
            if ($nowMinutes >= $range['start'] && $nowMinutes < $range['end']) {
                return (int) $range['period'];
            }
        }

        return null;
    }

    public static function nextPeriodNumber(
        Carbon|string|null $dateTime = null,
        ?AcademicTerm $term = null
    ): ?int {
        $carbon = self::toCarbon($dateTime);
        $nowMinutes = self::carbonToMinutes($carbon);

        foreach (self::periodStartTimes($term) as $period => $startMinutes) {
            if ($nowMinutes < $startMinutes) {
                return (int) $period;
            }
        }

        return null;
    }

    public static function periodStartTime(
        int $period,
        ?AcademicTerm $term = null
    ): ?string {
        $ranges = collect(self::periodRanges($term))->keyBy('period');

        $range = $ranges->get($period);

        if (! $range || ! isset($range['start'])) {
            return null;
        }

        return self::minutesToTime((int) $range['start']);
    }

    public static function periodEndTime(
        int $period,
        ?AcademicTerm $term = null
    ): ?string {
        $ranges = collect(self::periodRanges($term))->keyBy('period');

        $range = $ranges->get($period);

        if (! $range || ! isset($range['end'])) {
            return null;
        }

        return self::minutesToTime((int) $range['end']);
    }

    public static function timeLabel(
        int $periodStart,
        int $periodEnd,
        ?AcademicTerm $term = null
    ): string {
        $startTime = self::periodStartTime($periodStart, $term);
        $endTime = self::periodEndTime($periodEnd, $term);

        if (! $startTime || ! $endTime) {
            return '';
        }

        return "{$startTime} - {$endTime}";
    }

    public static function periodDateTimeRange(
        int $periodStart,
        int $periodEnd,
        ?AcademicTerm $term = null,
        Carbon|string|null $date = null
    ): array {
        $date = self::toCarbon($date)->startOfDay();

        $startTime = self::periodStartTime($periodStart, $term);
        $endTime = self::periodEndTime($periodEnd, $term);

        return [
            'start' => $startTime
                ? $date->copy()->setTimeFromTimeString($startTime)
                : null,
            'end' => $endTime
                ? $date->copy()->setTimeFromTimeString($endTime)
                : null,
        ];
    }

    public static function hasPeriodStarted(
        int $periodStart,
        int $periodEnd,
        ?AcademicTerm $term = null,
        Carbon|string|null $date = null,
        Carbon|string|null $dateTime = null
    ): bool {
        $range = self::periodDateTimeRange($periodStart, $periodEnd, $term, $date);
        $current = self::toCarbon($dateTime);

        if (! $range['start']) {
            return false;
        }

        return $current->gte($range['start']);
    }

    public static function isWithinPeriodRange(
        int $periodStart,
        int $periodEnd,
        ?AcademicTerm $term = null,
        Carbon|string|null $date = null,
        Carbon|string|null $dateTime = null
    ): bool {
        $range = self::periodDateTimeRange($periodStart, $periodEnd, $term, $date);
        $current = self::toCarbon($dateTime);

        if (! $range['start'] || ! $range['end']) {
            return false;
        }

        return $current->gte($range['start']) && $current->lt($range['end']);
    }

    public static function minutesToTime(int $minutes): string
    {
        $hour = floor($minutes / 60);
        $minute = $minutes % 60;

        return sprintf('%02d:%02d', $hour, $minute);
    }

    private static function termPeriodStartMinutes(?AcademicTerm $term = null): int
    {
        return self::timeToMinutes(
            $term?->period_start_time ?: self::DEFAULT_PERIOD_START_TIME
        ) ?? self::timeToMinutes(self::DEFAULT_PERIOD_START_TIME);
    }

    private static function termPeriodDurationMinutes(?AcademicTerm $term = null): int
    {
        $duration = (int) ($term?->period_duration_minutes ?: self::DEFAULT_PERIOD_DURATION_MINUTES);

        return $duration > 0
            ? $duration
            : self::DEFAULT_PERIOD_DURATION_MINUTES;
    }

    private static function timeToMinutes(?string $time): ?int
    {
        if (! $time) {
            return null;
        }

        $parts = explode(':', substr((string) $time, 0, 5));

        if (count($parts) < 2) {
            return null;
        }

        $hour = (int) $parts[0];
        $minute = (int) $parts[1];

        if ($hour < 0 || $hour > 23 || $minute < 0 || $minute > 59) {
            return null;
        }

        return ($hour * 60) + $minute;
    }

    private static function carbonToMinutes(Carbon $carbon): int
    {
        return ((int) $carbon->format('H') * 60) + (int) $carbon->format('i');
    }

    private static function toCarbon(Carbon|string|null $dateTime = null): Carbon
    {
        if ($dateTime instanceof Carbon) {
            return $dateTime->copy();
        }

        return Carbon::parse(
            $dateTime ?: now(config('app.timezone', 'Asia/Bangkok')),
            config('app.timezone', 'Asia/Bangkok')
        );
    }
}
