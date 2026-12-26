// Защитная нормализация ответов публичных эндпоинтов wiki-api
// (/v1/banners, /v1/lang, /v1/features/*): при недоступности сервиса или
// неожиданном формате ответа (например, HTML от прокси вместо JSON)
// возвращаем пустое значение вместо падения на рендере.

export const isPlainObject = (value: unknown): value is Record<string, unknown> => {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
        return false;
    }

    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
};

export const normalizeBannerList = <T>(data: unknown): T[] => {
    if (!Array.isArray(data)) return [];

    return data.filter(isPlainObject) as T[];
};

export const normalizeLangMap = (data: unknown): Record<string, string> => {
    if (!isPlainObject(data)) return {};

    const result: Record<string, string> = {};

    Object.entries(data).forEach(([key, value]) => {
        if (typeof value === "string") {
            result[key] = value;
        }
    });

    return result;
};

export const normalizeFeatureFlagsMap = (data: unknown): Record<string, boolean> => {
    if (!isPlainObject(data)) return {};

    const result: Record<string, boolean> = {};

    Object.entries(data).forEach(([key, value]) => {
        if (typeof value === "boolean") {
            result[key] = value;
        }
    });

    return result;
};
