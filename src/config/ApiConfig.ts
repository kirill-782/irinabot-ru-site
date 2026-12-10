import { AxiosRequestConfig } from "axios";

const DEFAULT_RU_API_URL = "https://api.irinabot.ru/";
const DEFAULT_COM_API_URL = "https://apicf.irinabot.com/";

export const resolveApiBaseUrl = (envApiUrl?: string, host?: string): string => {
    const trimmed = envApiUrl?.trim();

    if (trimmed) {
        return trimmed.replace(/\/+$/, "") + "/";
    }

    return host === "irinabot.com" ? DEFAULT_COM_API_URL : DEFAULT_RU_API_URL;
};

export const DEFAULT_CONFIG: AxiosRequestConfig = {
    baseURL: resolveApiBaseUrl(
        process.env.REACT_APP_API_URL,
        typeof window !== "undefined" ? window.location.host : undefined
    ),
};

export const ANONYMOUS_AUTHORITIES = ["MAP_READ", "MAP_READ_GLOBAL"];
