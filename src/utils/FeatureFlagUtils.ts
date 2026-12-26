import { DEFAULT_CONFIG } from "../config/ApiConfig";
import { FeatureFlagData, FeatureFlagKeys, FeatureFlagRepository } from "../config/FeatureFlags";
import { fetchJsonWithTimeout } from "./fetchJsonWithTimeout";
import { normalizeFeatureFlagsMap } from "./WikiResponseUtils";

// Накладывает ответ сервера на запечённый фоллбек. Берём только известные ключи с булевым
// значением: иначе строка "false" из кривого ответа включила бы фичу.
export const mergeFeatureFlags = (data: unknown): FeatureFlagRepository => {
    const result = { ...FeatureFlagData };
    const flags = normalizeFeatureFlagsMap(data);

    (Object.keys(result) as FeatureFlagKeys[]).forEach((key) => {
        if (Object.prototype.hasOwnProperty.call(flags, key)) {
            result[key] = flags[key];
        }
    });

    return result;
};

export const fetchFeatureFlags = async (scope = "webapp"): Promise<Record<string, boolean>> => {
    try {
        const data = await fetchJsonWithTimeout(
            `${DEFAULT_CONFIG.baseURL}v1/features/${encodeURIComponent(scope)}`
        );
        return normalizeFeatureFlagsMap(data);
    } catch {
        return {};
    }
};

export const importFeatureFlags = async (scope = "webapp"): Promise<FeatureFlagRepository> => {
    const data = await fetchFeatureFlags(scope);
    return mergeFeatureFlags(data);
};
