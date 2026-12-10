import { DropdownItemProps } from "semantic-ui-react";
import { GetLanguageStaring } from "../hooks/useLanguage";
import { LanguageData } from "../localization/Lang";

// Базовый словарь платформ из таблицы game_platform (fallback, если GET /v1/game-platforms недоступен).
export const DEFAULT_GAME_PLATFORMS: string[] = [
    "iccup",
    "other",
    "rubattle_net",
    "self_platform",
];

export const normalizeGamePlatformCode = (value?: string | null): string =>
    (value ?? "").trim().toLowerCase();

export const getDefaultGamePlatform = (platforms: readonly string[] = DEFAULT_GAME_PLATFORMS): string => {
    const source = platforms.length > 0 ? platforms : DEFAULT_GAME_PLATFORMS;
    if (source.includes("iccup")) return "iccup";
    return source[0];
};

export const isKnownGamePlatform = (
    value: string | null | undefined,
    platforms: readonly string[] = DEFAULT_GAME_PLATFORMS
): boolean => {
    const normalized = normalizeGamePlatformCode(value);
    if (!normalized) return false;
    const source = platforms.length > 0 ? platforms : DEFAULT_GAME_PLATFORMS;
    return source.includes(normalized);
};

// Человекочитаемая подпись кода из словаря game_platform.
// Неизвестные коды (например, добавленные в таблицу game_platform позже) возвращаются как есть.
export const getGamePlatformLabel = (
    code: string | null | undefined,
    t?: GetLanguageStaring
): string => {
    const raw = (code ?? "").trim();
    if (!raw) return "";

    switch (raw.toLowerCase()) {
        case "iccup":
            return "iCCup";
        case "rubattle_net":
            return "RuBattle.Net";
        case "self_platform":
            return t ? t("gamePlatformSelfPlatform") : LanguageData.gamePlatformSelfPlatform;
        case "other":
            return t ? t("gamePlatformOther") : LanguageData.gamePlatformOther;
        default:
            return raw;
    }
};

// Собирает опции для Semantic UI Dropdown из справочника платформ.
// Если текущее значение отсутствует в словаре (устаревший код вроде "I"), сохраняет его
// в начале списка с явной пометкой, чтобы пользователь видел текущее значение и мог выбрать валидное.
export const buildGamePlatformOptions = (
    platforms: readonly string[],
    t?: GetLanguageStaring,
    currentValue?: string | null
): DropdownItemProps[] => {
    const source = platforms.length > 0 ? platforms : DEFAULT_GAME_PLATFORMS;

    const options: DropdownItemProps[] = source.map((code) => {
        const label = getGamePlatformLabel(code, t);
        return {
            key: code,
            value: code,
            text: label,
            description: label !== code ? code : undefined,
        };
    });

    const rawCurrent = currentValue ?? "";
    if (rawCurrent.trim() && !source.includes(rawCurrent)) {
        const isKnownNormalized = isKnownGamePlatform(rawCurrent, source);
        const legacyText = isKnownNormalized
            ? getGamePlatformLabel(rawCurrent, t)
            : t
            ? t("gamePlatformLegacyOption", { value: rawCurrent })
            : LanguageData.gamePlatformLegacyOption.replace("{value}", rawCurrent);

        options.unshift({
            key: `legacy:${rawCurrent}`,
            value: rawCurrent,
            text: legacyText,
        });
    }

    return options;
};
