import { DEFAULT_CONFIG } from "../config/ApiConfig";
import { SITE_LOCALE } from "../config/Locales";
import { fetchJsonWithTimeout } from "./fetchJsonWithTimeout";
import { normalizeLangMap } from "./WikiResponseUtils";

export const fetchLangPack = async (locale: string): Promise<Record<string, string>> => {
    try {
        const data = await fetchJsonWithTimeout(`${DEFAULT_CONFIG.baseURL}v1/lang?locale=${locale}`);
        return normalizeLangMap(data);
    } catch {
        return {};
    }
};

export const importLocales = async (locale: string) => {
    const [site, timeAgo] = await Promise.all([
        fetchLangPack(locale),
        locale === "en-US"
            ? import("javascript-time-ago/locale/en.json")
            : import("javascript-time-ago/locale/ru.json"),
    ]);

    return {
        timeAgo: timeAgo.default,
        site,
    };
};

export const getLocale = () => {
    return SITE_LOCALE;
};
