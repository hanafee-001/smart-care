import {
    THAI_MONTH_NAMES_SHORT,
    THAI_WEEKDAY_NAMES,
    parseThaiDate,
    toDateInputValue,
} from "@/utils/thaiDate";

export function getDefaultSchoolDate() {
    const today = new Date();
    const day = today.getDay();

    // เสาร์ → จันทร์
    if (day === 6) {
        today.setDate(today.getDate() + 2);
    }

    // อาทิตย์ → จันทร์
    if (day === 0) {
        today.setDate(today.getDate() + 1);
    }

    return toDateInputValue(today);
}

export function getMondayOfWeek(dateValue) {
    const target = parseThaiDate(dateValue);

    if (!target) return null;

    const day = target.getDay();
    const diff = day === 0 ? -6 : 1 - day;

    const monday = new Date(target);
    monday.setDate(target.getDate() + diff);

    return monday;
}

export function getWeekDays(dateValue) {
    const monday = getMondayOfWeek(dateValue);

    if (!monday) return [];

    return Array.from({ length: 5 }).map((_, index) => {
        const current = new Date(monday);
        current.setDate(monday.getDate() + index);

        return {
            label: THAI_WEEKDAY_NAMES[index],
            date: toDateInputValue(current),
            shortDate: `${current.getDate()}/${THAI_MONTH_NAMES_SHORT[current.getMonth()]}`,
        };
    });
}
