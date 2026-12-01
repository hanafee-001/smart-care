export function getSchedulePeriodLabel(schedule) {
    if (schedule?.period_start && schedule?.period_end) {
        return `คาบ ${schedule.period_start}-${schedule.period_end}`;
    }

    if (schedule?.period_no) {
        return `คาบ ${schedule.period_no}`;
    }

    return "ไม่ระบุคาบ";
}

export function getScheduleTimeLabel(schedule) {
    return (
        schedule?.period_time_label ||
        schedule?.time_label ||
        (schedule?.start_time && schedule?.end_time
            ? `${schedule.start_time} - ${schedule.end_time}`
            : "")
    );
}

function toMinutes(timeValue) {
    if (!timeValue) return null;

    const [hour, minute] = String(timeValue)
        .slice(0, 5)
        .split(":")
        .map(Number);

    if (Number.isNaN(hour) || Number.isNaN(minute)) {
        return null;
    }

    return hour * 60 + minute;
}

function getCurrentPeriodNumber(nowMinutes) {
    /*
    |--------------------------------------------------------------------------
    | ตารางคาบมาตรฐานของวิทยาลัย
    |--------------------------------------------------------------------------
    | คาบ 1 = 08:30 - 09:30
    | คาบ 2 = 09:30 - 10:30
    | คาบ 3 = 10:30 - 11:30
    | คาบ 4 = 11:30 - 12:30
    | พักเที่ยง 12:30 - 13:30
    | คาบ 5 = 13:30 - 14:30
    | คาบ 6 = 14:30 - 15:30
    | คาบ 7 = 15:30 - 16:30
    | คาบ 8 = 16:30 - 17:30
    */

    const periodRanges = [
        { period: 1, start: 8 * 60 + 30, end: 9 * 60 + 30 },
        { period: 2, start: 9 * 60 + 30, end: 10 * 60 + 30 },
        { period: 3, start: 10 * 60 + 30, end: 11 * 60 + 30 },
        { period: 4, start: 11 * 60 + 30, end: 12 * 60 + 30 },
        { period: 5, start: 13 * 60 + 30, end: 14 * 60 + 30 },
        { period: 6, start: 14 * 60 + 30, end: 15 * 60 + 30 },
        { period: 7, start: 15 * 60 + 30, end: 16 * 60 + 30 },
        { period: 8, start: 16 * 60 + 30, end: 17 * 60 + 30 },
    ];

    const found = periodRanges.find(
        (item) => nowMinutes >= item.start && nowMinutes < item.end
    );

    return found?.period || null;
}

export function getDefaultActiveScheduleIndex(schedules = [], selectedDate) {
    if (!schedules.length) return 0;

    const today = new Date();
    const date = selectedDate ? new Date(`${selectedDate}T00:00:00`) : today;

    const isToday =
        today.getFullYear() === date.getFullYear() &&
        today.getMonth() === date.getMonth() &&
        today.getDate() === date.getDate();

    if (!isToday) return 0;

    const nowMinutes = today.getHours() * 60 + today.getMinutes();

    /*
    |--------------------------------------------------------------------------
    | 1) ใช้เวลาจริงจาก Backend ก่อน
    |--------------------------------------------------------------------------
    | หลังจากปรับ AttendanceController ให้ส่ง start_time/end_time
    | ฝั่ง React จะใช้ค่านี้ก่อนเสมอ เช่น 13:30 - 15:30
    */
    const foundByTimeIndex = schedules.findIndex((schedule) => {
        const start = toMinutes(schedule.start_time);
        const end = toMinutes(schedule.end_time);

        if (start === null || end === null) {
            return false;
        }

        return nowMinutes >= start && nowMinutes < end;
    });

    if (foundByTimeIndex >= 0) {
        return foundByTimeIndex;
    }

    /*
    |--------------------------------------------------------------------------
    | 2) Fallback จากเลขคาบ
    |--------------------------------------------------------------------------
    | ใช้กรณี backend ยังไม่ได้ส่ง start_time/end_time มา
    */
    const currentPeriod = getCurrentPeriodNumber(nowMinutes);

    if (currentPeriod) {
        const foundByPeriodIndex = schedules.findIndex((schedule) => {
            return (
                Number(schedule.period_start) <= currentPeriod &&
                Number(schedule.period_end) >= currentPeriod
            );
        });

        if (foundByPeriodIndex >= 0) {
            return foundByPeriodIndex;
        }
    }

    const nextScheduleIndex = schedules.findIndex((schedule) => {
        const start = toMinutes(schedule.start_time);

        if (start === null) {
            return false;
        }

        return nowMinutes < start;
    });

    if (nextScheduleIndex >= 0) {
        return nextScheduleIndex;
    }

    /*
    |--------------------------------------------------------------------------
    | ถ้าเป็นวันนี้ และไม่มีคาบปัจจุบัน/คาบถัดไปแล้ว
    |--------------------------------------------------------------------------
    | เช่น เลยคาบสุดท้ายของวันแล้ว ไม่ควร fallback ไปคาบแรก
    */
    return -1;
}