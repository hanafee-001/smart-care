export const SUBJECT_VOCATIONAL_CATEGORIES = {
    "00": "วิชาเรียนร่วม",
    "02": "ประเภทวิชาบริหารธุรกิจ",
    "04": "ประเภทวิชาคหกรรม",
    "15": "ประเภทวิชาอุตสาหกรรมอาหาร",
    "18": "ประเภทวิชาอุตสาหกรรมแฟชั่นและสิ่งทอ",
    "19": "ประเภทวิชาอุตสาหกรรมดิจิทัลและเทคโนโลยีสารสนเทศ",
};

export const SUBJECT_CURRICULUM_SECTIONS = {
    core_competency: "หมวดวิชาสมรรถนะแกนกลาง",
    vocational_adjustment: "รายวิชาปรับพื้นฐานวิชาชีพ",
    vocational_foundation: "กลุ่มสมรรถนะวิชาชีพพื้นฐาน",
    vocational_specific: "กลุ่มสมรรถนะวิชาชีพเฉพาะ",
    vocational_elective: "กลุ่มสมรรถนะวิชาชีพเลือก",
    extracurricular_activity: "กิจกรรมเสริมหลักสูตร",
};

export const SUBJECT_DEPARTMENT_CODE_BY_PREFIX = {
    "0000": "100",
    "0001": "100",

    "0200": "203",
    "0201": "201",
    "0202": "202",
    "0204": "204",
    "0211": "204",
    "0212": "212",
    "0215": "203",
    "0216": "203",

    "0400": "404",
    "0406": "404",

    "1500": "407",
    "1504": "407",

    "1800": "412",
    "1802": "412",
    "1804": "412",

    "1905": "910",
    "1906": "910",
    "1910": "910",
};

export function normalizeSubjectCode(value) {
    const normalized = String(value || "")
        .trim()
        .replace(/[–—−‐‑]/g, "-")
        .replace(/\s+/g, "");

    if (/^\d{9}$/.test(normalized)) {
        return `${normalized.slice(0, 5)}-${normalized.slice(5)}`;
    }

    return normalized;
}

export function analyzeSubjectCode(value) {
    const subjectCode = normalizeSubjectCode(value);

    if (!/^\d{5}-\d{4}$/.test(subjectCode)) {
        return {
            subjectCode,
            isValid: false,
        };
    }

    const educationLevelCode = subjectCode.slice(0, 1);
    const vocationalCategoryCode = subjectCode.slice(1, 3);
    const fieldCode = subjectCode.slice(3, 5);
    const subjectPrefix = `${vocationalCategoryCode}${fieldCode}`;
    const curriculumGroupCode = subjectCode.slice(6, 8);
    const sequenceCode = subjectCode.slice(8, 10);
    const curriculumSection = resolveCurriculumSection(
        subjectPrefix,
        curriculumGroupCode
    );

    return {
        subjectCode,
        isValid: true,
        educationLevelCode,
        educationLevelLabel:
            educationLevelCode === "2"
                ? "ปวช."
                : educationLevelCode === "3"
                  ? "ปวส."
                  : "ไม่พบระดับ",
        vocationalCategoryCode,
        vocationalCategoryLabel:
            SUBJECT_VOCATIONAL_CATEGORIES[vocationalCategoryCode] ||
            "ไม่พบประเภทวิชา",
        fieldCode,
        subjectPrefix,
        curriculumGroupCode,
        sequenceCode,
        curriculumSection,
        curriculumSectionLabel:
            SUBJECT_CURRICULUM_SECTIONS[curriculumSection] ||
            "ไม่พบหมวดวิชา",
        isSharedSubject: vocationalCategoryCode === "00",
        suggestedDepartmentCode:
            SUBJECT_DEPARTMENT_CODE_BY_PREFIX[subjectPrefix] || "100",
    };
}

function resolveCurriculumSection(subjectPrefix, curriculumGroupCode) {
    if (subjectPrefix === "0000") {
        const groupNumber = Number(curriculumGroupCode);

        if (groupNumber >= 11 && groupNumber <= 16) {
            return "core_competency";
        }

        if (curriculumGroupCode === "20") {
            return "extracurricular_activity";
        }
    }

    const firstDigit = curriculumGroupCode.slice(0, 1);

    if (firstDigit === "0") return "vocational_adjustment";
    if (firstDigit === "1") return "vocational_foundation";
    if (firstDigit === "2") return "vocational_specific";

    if (["3", "4", "5", "6", "7", "8"].includes(firstDigit)) {
        return "vocational_elective";
    }

    return null;
}
