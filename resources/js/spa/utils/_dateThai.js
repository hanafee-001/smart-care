const thaiMonths = [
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

const thaiDays = [
    "วันอาทิตย์",
    "วันจันทร์",
    "วันอังคาร",
    "วันพุธ",
    "วันพฤหัสบดี",
    "วันศุกร์",
    "วันเสาร์",
];

function parseDate(value) {
    if (!value) return null;

    // รองรับ YYYY-MM-DD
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

export function formatThaiDateLong(value) {
    const date = parseDate(value);

    if (!date) return "-";

    const day = date.getDate();
    const month = thaiMonths[date.getMonth()];
    const year = date.getFullYear() + 543;

    return `${day} ${month} ${year}`;
}

export function formatThaiDayName(value) {
    const date = parseDate(value);

    if (!date) return "-";

    return thaiDays[date.getDay()];
}

export function formatThaiDateWithDay(value) {
    const dateText = formatThaiDateLong(value);
    const dayText = formatThaiDayName(value);

    if (dateText === "-" || dayText === "-") return "-";

    return `${dateText} · ${dayText}`;
}