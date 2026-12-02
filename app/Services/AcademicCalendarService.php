<?php

namespace App\Services;

use App\Models\AcademicCalendarEvent;
use App\Models\AcademicTerm;
use Carbon\Carbon;

class AcademicCalendarService
{
    /**
     * ตรวจว่าวันที่ระบุเป็นวันเรียนสำหรับเช็คชื่อหน้าเสาธงหรือไม่
     */
    public function getMorningAssemblyAvailability(AcademicTerm $term, string|Carbon $date): array
    {
        $date = $date instanceof Carbon
            ? $date->copy()->startOfDay()
            : Carbon::parse($date)->startOfDay();

        $event = AcademicCalendarEvent::query()
            ->where('academic_term_id', $term->id)
            ->whereDate('event_date', $date)
            ->where('is_active', true)
            ->where('affects_morning_assembly', true)
            ->first();

        if ($event) {
            return [
                'is_school_day' => (bool) $event->is_school_day,
                'morning_assembly_available' => (bool) $event->is_school_day,
                'event' => $event,
                'source' => 'calendar_event',
            ];
        }

        $isWeekday = ! in_array((int) $date->dayOfWeekIso, [6, 7], true);

        return [
            'is_school_day' => $isWeekday,
            'morning_assembly_available' => $isWeekday,
            'event' => null,
            'source' => 'default_weekday_rule',
        ];
    }

    /**
     * ตรวจว่าวันที่ระบุเป็นวันเรียนสำหรับเช็คชื่อเข้าเรียนหรือไม่
     * เตรียมไว้ให้ Attendance เดิมใช้ต่อในอนาคต
     */
    public function getClassAttendanceAvailability(AcademicTerm $term, string|Carbon $date): array
    {
        $date = $date instanceof Carbon
            ? $date->copy()->startOfDay()
            : Carbon::parse($date)->startOfDay();

        $event = AcademicCalendarEvent::query()
            ->where('academic_term_id', $term->id)
            ->whereDate('event_date', $date)
            ->where('is_active', true)
            ->where('affects_class_attendance', true)
            ->first();

        if ($event) {
            return [
                'is_school_day' => (bool) $event->is_school_day,
                'class_attendance_available' => (bool) $event->is_school_day,
                'event' => $event,
                'source' => 'calendar_event',
            ];
        }

        $isWeekday = ! in_array((int) $date->dayOfWeekIso, [6, 7], true);

        return [
            'is_school_day' => $isWeekday,
            'class_attendance_available' => $isWeekday,
            'event' => null,
            'source' => 'default_weekday_rule',
        ];
    }

    /**
     * คำนวณสัปดาห์ที่ของภาคเรียนจาก start_date ของ academic term
     */
    public function calculateWeekNo(AcademicTerm $term, string|Carbon $date): ?int
    {
        if (! $term->start_date) {
            return null;
        }

        $date = $date instanceof Carbon
            ? $date->copy()->startOfDay()
            : Carbon::parse($date)->startOfDay();

        $startDate = $term->start_date instanceof Carbon
            ? $term->start_date->copy()->startOfDay()
            : Carbon::parse($term->start_date)->startOfDay();

        if ($date->lt($startDate)) {
            return null;
        }

        return (int) floor($startDate->diffInDays($date) / 7) + 1;
    }
}
