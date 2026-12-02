<?php

namespace App\Support;

use Carbon\Carbon;

class ThaiDate
{
    public static function daysShort(): array
    {
        return config('smartcare.thai_date.days_short', []);
    }

    public static function daysFullByEnglish(): array
    {
        return config('smartcare.thai_date.days_full_by_english', []);
    }

    public static function monthsFull(): array
    {
        return config('smartcare.thai_date.months_full', []);
    }

    public static function monthsShort(): array
    {
        return config('smartcare.thai_date.months_short', []);
    }

    public static function dayShort(Carbon|string|null $dateOrIsoDay): string
    {
        if ($dateOrIsoDay === null || $dateOrIsoDay === '') {
            return '-';
        }

        $isoDay = is_numeric($dateOrIsoDay)
            ? (int) $dateOrIsoDay
            : Carbon::parse($dateOrIsoDay)->dayOfWeekIso;

        return (string) (self::daysShort()[$isoDay] ?? '-');
    }

    public static function dayFull(Carbon|string|null $date): string
    {
        if (! $date) {
            return '-';
        }

        $carbon = Carbon::parse($date);

        return (string) (self::daysFullByEnglish()[$carbon->format('l')] ?? '-');
    }

    public static function monthFull(int|string|null $month): string
    {
        if ($month === null || $month === '') {
            return '-';
        }

        return (string) (self::monthsFull()[(int) $month] ?? '-');
    }

    public static function monthShort(int|string|null $month): string
    {
        if ($month === null || $month === '') {
            return '-';
        }

        return (string) (self::monthsShort()[(int) $month] ?? '-');
    }

    public static function fullDate($date): string
    {
        if (! $date) {
            return '-';
        }

        $carbon = Carbon::parse($date);
        $dayName = self::dayFull($carbon);
        $day = (int) $carbon->format('j');
        $month = self::monthFull((int) $carbon->format('n'));
        $year = (int) $carbon->format('Y') + 543;

        return "{$dayName}ที่ {$day} {$month} {$year}";
    }

    public static function dateOnly($date): string
    {
        if (! $date) {
            return '-';
        }

        $carbon = Carbon::parse($date);
        $day = (int) $carbon->format('j');
        $month = self::monthFull((int) $carbon->format('n'));
        $year = (int) $carbon->format('Y') + 543;

        return "{$day} {$month} {$year}";
    }

    public static function shortDate($date): string
    {
        if (! $date) {
            return '-';
        }

        $carbon = Carbon::parse($date);
        $day = (int) $carbon->format('j');
        $month = self::monthShort((int) $carbon->format('n'));
        $year = (int) $carbon->format('Y') + 543;

        return "{$day} {$month} {$year}";
    }

    public static function shortDayDate(Carbon|string|null $date): string
    {
        if (! $date) {
            return '-';
        }

        $carbon = Carbon::parse($date);
        $day = self::dayShort($carbon);

        return "{$day} " . $carbon->format('j/n');
    }
}
