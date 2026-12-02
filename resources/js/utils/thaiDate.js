export const THAI_MONTH_NAMES_FULL = [
    "มกราคม",
    "กุมภาพันธ์",
    "มีนาคม",
    "เมษายน",
    "พฤษภาคม",
    "มิถุนายน",
    "กรกฎาคม",
    "สิงหาคม",
    "กันยายน",
    "ตุลาคม",
    "พฤศจิกายน",
    "ธันวาคม",
];

export const THAI_MONTH_NAMES_SHORT = [
    "ม.ค.",
    "ก.พ.",
    "มี.ค.",
    "เม.ย.",
    "พ.ค.",
    "มิ.ย.",
    "ก.ค.",
    "ส.ค.",
    "ก.ย.",
    "ต.ค.",
    "พ.ย.",
    "ธ.ค.",
];

export const THAI_DAY_NAMES_FULL = [
    "วันอาทิตย์",
    "วันจันทร์",
    "วันอังคาร",
    "วันพุธ",
    "วันพฤหัสบดี",
    "วันศุกร์",
    "วันเสาร์",
];

export const THAI_DAY_NAMES_SHORT = [
    "อา.",
    "จ.",
    "อ.",
    "พ.",
    "พฤ.",
    "ศ.",
    "ส.",
];

export const THAI_WEEKDAY_NAMES = [
    "จันทร์",
    "อังคาร",
    "พุธ",
    "พฤหัสบดี",
    "ศุกร์",
];

export const THAI_DAY_NAMES_SHORT_BY_ISO = {
    1: "จ.",
    2: "อ.",
    3: "พ.",
    4: "พฤ.",
    5: "ศ.",
    6: "ส.",
    7: "อา.",
};

// Alias เผื่อไฟล์เก่าหรือไฟล์ใหม่บางหน้าเรียกชื่อแบบสั้น
export const THAI_MONTHS_FULL = THAI_MONTH_NAMES_FULL;
export const THAI_MONTHS_SHORT = THAI_MONTH_NAMES_SHORT;
export const THAI_DAYS_FULL = THAI_DAY_NAMES_FULL;
export const THAI_DAYS_SHORT = THAI_DAY_NAMES_SHORT;
export const THAI_WEEKDAYS = THAI_WEEKDAY_NAMES;

export function parseThaiDate(value) {
    if (!value) return null;

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    // รองรับ YYYY-MM-DD โดยไม่ให้ timezone ทำให้วันคลาดเคลื่อน
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [year, month, day] = value.split("-").map(Number);
        return new Date(year, month - 1, day);
    }

    // รองรับ 01/06/2026
    if (typeof value === "string" && /^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
        const [day, month, year] = value.split("/").map(Number);
        return new Date(year, month - 1, day);
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
}

export function toDateInputValue(value) {
    const date = parseThaiDate(value);

    if (!date) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

export function getThaiMonthFull(monthIndexOrNumber) {
    const index = Number(monthIndexOrNumber);

    if (Number.isNaN(index)) return "";

    // รองรับทั้ง 0-11 และ 1-12
    const resolvedIndex = index >= 1 && index <= 12 ? index - 1 : index;

    return THAI_MONTH_NAMES_FULL[resolvedIndex] || "";
}

export function getThaiMonthShort(monthIndexOrNumber) {
    const index = Number(monthIndexOrNumber);

    if (Number.isNaN(index)) return "";

    // รองรับทั้ง 0-11 และ 1-12
    const resolvedIndex = index >= 1 && index <= 12 ? index - 1 : index;

    return THAI_MONTH_NAMES_SHORT[resolvedIndex] || "";
}

export function getThaiDayFull(dayIndex) {
    return THAI_DAY_NAMES_FULL[Number(dayIndex)] || "";
}

export function getThaiDayShort(dayIndex) {
    return THAI_DAY_NAMES_SHORT[Number(dayIndex)] || "";
}

export function getThaiIsoDayShort(isoDay) {
    return THAI_DAY_NAMES_SHORT_BY_ISO[Number(isoDay)] || "";
}

export function formatThaiDateLong(value) {
    const date = parseThaiDate(value);

    if (!date) return "-";

    const day = date.getDate();
    const month = THAI_MONTH_NAMES_FULL[date.getMonth()];
    const year = date.getFullYear() + 543;

    return `${day} ${month} ${year}`;
}

export function formatThaiDateShort(value) {
    const date = parseThaiDate(value);

    if (!date) return "-";

    const day = date.getDate();
    const month = THAI_MONTH_NAMES_SHORT[date.getMonth()];
    const year = date.getFullYear() + 543;

    return `${day} ${month} ${year}`;
}

export function formatThaiDayName(value) {
    const date = parseThaiDate(value);

    if (!date) return "-";

    return THAI_DAY_NAMES_FULL[date.getDay()] || "-";
}

export function formatThaiDateWithDay(value) {
    const dateText = formatThaiDateLong(value);
    const dayText = formatThaiDayName(value);

    if (dateText === "-" || dayText === "-") return "-";

    return `${dateText} · ${dayText}`;
}

export function formatSelectedDate(value) {
    const date = parseThaiDate(value);

    if (!date) return "-";

    return date.toLocaleDateString("th-TH", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}
