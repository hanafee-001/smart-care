import {
    THAI_DAY_NAMES_SHORT_BY_ISO,
} from "@/utils/thaiDate";

export const SCHOOL_DAY_OPTIONS = [
    { value: 1, label: "จันทร์", short: "จ.", compact: "จ" },
    { value: 2, label: "อังคาร", short: "อ.", compact: "อ" },
    { value: 3, label: "พุธ", short: "พ.", compact: "พ" },
    { value: 4, label: "พฤหัสบดี", short: "พฤ.", compact: "พฤ" },
    { value: 5, label: "ศุกร์", short: "ศ.", compact: "ศ" },
];

export const WEEK_DAY_OPTIONS = [
    ...SCHOOL_DAY_OPTIONS,
    { value: 6, label: "เสาร์", short: "ส.", compact: "ส" },
    { value: 7, label: "อาทิตย์", short: "อา.", compact: "อา" },
];

export const ENGLISH_DAY_TO_ISO = {
    monday: 1,
    tuesday: 2,
    wednesday: 3,
    thursday: 4,
    friday: 5,
    saturday: 6,
    sunday: 7,
};

export const WEEK_DAY_LABELS = WEEK_DAY_OPTIONS.reduce((carry, item) => {
    carry[item.value] = item.label;
    return carry;
}, {});

export const WEEK_DAY_SHORT_LABELS = WEEK_DAY_OPTIONS.reduce((carry, item) => {
    carry[item.value] = item.short;
    return carry;
}, {});

export const WEEK_DAY_COMPACT_LABELS = WEEK_DAY_OPTIONS.reduce((carry, item) => {
    carry[item.value] = item.compact || item.short;
    return carry;
}, {});

export const SCHOOL_DAY_LABELS = SCHOOL_DAY_OPTIONS.reduce((carry, item) => {
    carry[item.value] = item.label;
    return carry;
}, {});

export const SCHOOL_DAY_SHORT_LABELS = SCHOOL_DAY_OPTIONS.reduce((carry, item) => {
    carry[item.value] = item.short;
    return carry;
}, {});

export function normalizeDayValue(value) {
    if (value === null || value === undefined || value === "") {
        return null;
    }

    if (typeof value === "string") {
        const lowered = value.trim().toLowerCase();

        if (ENGLISH_DAY_TO_ISO[lowered]) {
            return ENGLISH_DAY_TO_ISO[lowered];
        }
    }

    const numericValue = Number(value);

    return Number.isNaN(numericValue) ? null : numericValue;
}

export function getWeekDayLabel(value, fallback = "-") {
    const normalized = normalizeDayValue(value);

    return WEEK_DAY_LABELS[normalized] || fallback;
}

export function getSchoolDayLabel(value, fallback = "-") {
    const normalized = normalizeDayValue(value);

    return SCHOOL_DAY_LABELS[normalized] || fallback;
}

export function getWeekDayShortLabel(value, fallback = "-") {
    const normalized = normalizeDayValue(value);

    return WEEK_DAY_SHORT_LABELS[normalized]
        || THAI_DAY_NAMES_SHORT_BY_ISO?.[normalized]
        || fallback;
}

export function getSchoolDayShortLabel(value, fallback = "-") {
    const normalized = normalizeDayValue(value);

    return SCHOOL_DAY_SHORT_LABELS[normalized]
        || THAI_DAY_NAMES_SHORT_BY_ISO?.[normalized]
        || fallback;
}

export function getWeekDayCompactLabel(value, fallback = "-") {
    const normalized = normalizeDayValue(value);

    return WEEK_DAY_COMPACT_LABELS[normalized] || fallback;
}
