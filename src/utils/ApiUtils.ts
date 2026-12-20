import { GetLanguageStaring } from "../hooks/useLanguage";
import { LanguageData, LanguageRepositoryKeys } from "../localization/Lang";

export interface ProblemDetailPayload {
    type?: string;
    title?: string;
    status?: number;
    detail?: string;
    instance?: string;
    params?: Record<string, unknown>;
}

const URN_BANLIST_UNKNOWN_PVPGN_REALM = "urn:irinabot:error:hostbot:banlist:unknown-pvpgn-realm";
const URN_PRESET_UNKNOWN_REALM_TAG = "urn:irinabot:error:hostbot:preset:unknown-realm-tag";
export const EXTERNAL_GAME_CONNECTOR_REQUIRED_ERROR_TYPE =
    "urn:irinabot:error:hostbot:game:external-game-connector-required";

const formatMessage = (
    key: LanguageRepositoryKeys,
    options?: Record<string, string | number | boolean | null | undefined>,
    t?: GetLanguageStaring
): string => {
    if (t) {
        return t(key, options);
    }

    let result: string = LanguageData[key];
    if (options && result) {
        Object.entries(options).forEach(([paramKey, paramValue]) => {
            result = result.replaceAll(`{${paramKey}}`, String(paramValue ?? ""));
        });
    }

    return result;
};

const formatKnownProblemDetail = (
    data: ProblemDetailPayload,
    t?: GetLanguageStaring
): string | null => {
    if (typeof data.type !== "string" || !data.type) {
        return null;
    }

    const rawRealm = data.params?.realm;
    const realm = rawRealm !== null && rawRealm !== undefined ? String(rawRealm).trim() : "";

    if (data.type === URN_BANLIST_UNKNOWN_PVPGN_REALM) {
        return realm
            ? formatMessage("apiErrorUnknownPvpgnRealm", { realm }, t)
            : formatMessage("apiErrorUnknownPvpgnRealmEmpty", undefined, t);
    }

    if (data.type === URN_PRESET_UNKNOWN_REALM_TAG) {
        return realm
            ? formatMessage("apiErrorUnknownRealmTag", { realm }, t)
            : formatMessage("apiErrorUnknownRealmTagEmpty", undefined, t);
    }

    if (data.type === EXTERNAL_GAME_CONNECTOR_REQUIRED_ERROR_TYPE) {
        return formatMessage("connectorAddButtonRestErrorExternalConnectorRequired", undefined, t);
    }

    return null;
};

export const convertErrorResponseToString = (error: any, t?: GetLanguageStaring): string => {
    if (error?.response) {
        const data = error.response.data;

        if (data && typeof data === "object") {
            const localizedProblem = formatKnownProblemDetail(data as ProblemDetailPayload, t);
            if (localizedProblem) {
                return localizedProblem;
            }

            if (data.code !== undefined && data.message !== undefined) {
                return `${data.code}: ${data.message}`;
            }

            if (typeof data.detail === "string" && data.detail.trim()) {
                return data.detail.trim();
            }

            if (typeof data.title === "string" && data.title.trim()) {
                return data.title.trim();
            }
        }

        return `Server status ${error.response.status}`;
    }

    return error ? error.toString() : "Unknown error";
};
