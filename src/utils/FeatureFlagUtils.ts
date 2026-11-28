import { DEFAULT_CONFIG } from "../config/ApiConfig";
import { FeatureFlagData, FeatureFlagKeys, FeatureFlagRepository } from "../config/FeatureFlags";
import { fetchJsonWithTimeout } from "./fetchJsonWithTimeout";

// Накладывает ответ сервера на запечённый фоллбек. Берём только известные ключи с булевым
// значением: иначе строка "false" из кривого ответа включила бы фичу.
export const mergeFeatureFlags = (data: unknown): FeatureFlagRepository => {
    const result = { ...FeatureFlagData };

    if (!data || typeof data !== "object") return result;

    (Object.keys(result) as FeatureFlagKeys[]).forEach((key) => {
        const value = (data as Record<string, unknown>)[key];

        if (typeof value === "boolean") result[key] = value;
    });

    return result;
};

export const importFeatureFlags = async (): Promise<FeatureFlagRepository> => {
    const data = await fetchJsonWithTimeout(`${DEFAULT_CONFIG.baseURL}v1/features/webapp`);
    return mergeFeatureFlags(data);
};
