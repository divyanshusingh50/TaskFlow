export const WORK_TYPES = Object.freeze({
    IT_SOFTWARE: "IT_SOFTWARE",
    IT_SERVICES: "IT_SERVICES",
    CONSULTING: "CONSULTING",
    MARKETING: "MARKETING",
    FINANCE: "FINANCE",
    HEALTHCARE: "HEALTHCARE",
    EDUCATION: "EDUCATION",
    MANUFACTURING: "MANUFACTURING",
    CONSTRUCTION: "CONSTRUCTION",
    RETAIL: "RETAIL",
    OTHER: "OTHER",
});

export const WORK_TYPE_VALUES = Object.freeze(Object.values(WORK_TYPES));

export function isValidWorkType(value) {
    return WORK_TYPE_VALUES.includes(value);
}
