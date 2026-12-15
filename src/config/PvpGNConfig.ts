import { GetLanguageStaring } from "../hooks/useLanguage";
import { LanguageData } from "../localization/Lang";
import { getGamePlatformLabel } from "../utils/GamePlatforms";

export interface OnlineStatsRow {
    categoryType: "all" | "lobby" | "started" | "realm" | "patch" | "other";
    categoryArgument: string;
    lobbyCount: number;
    playersCount: number;
}

// Соответствие значений player.realm (как новых кодов game_platform, так и старых значений WebSocket)
// категориям статистики онлайна. Значения "other" и "127.0.0.1" намеренно не входят в словарь
// и попадают в categoryType: "other".
export const realmToCategory: Record<string, string> = {
    "178.218.214.114": "iccup",
    iccup: "iccup",
    connector: "connector",
    self_platform: "self_platform",
    "pvpgn.onligamez.ru": "ozbnet",
    "Rubattle.net": "rubattlenet",
    "rubattle.net": "rubattlenet",
    rubattle_net: "rubattlenet",
    "w3.europebattle.net": "europebattlenet",
    europebattle_net: "europebattlenet",
    "server.eurobattle.net": "eurobattlenet",
    eurobattle_net: "eurobattlenet",
};

export const realmCategoryToRealmName: Record<string, string> = {
    iccup: "iCCup",
    connector: "IrInA Connector",
    self_platform: LanguageData.gamePlatformSelfPlatform,
    ozbnet: "OZBnet",
    rubattlenet: "RuBattle.Net",
    europebattlenet: "Europebattle.net",
    eurobattlenet: "EuroBattle.Net",
};

export const resolveRealmCategory = (realm?: string | null): string | null => {
    const raw = (realm ?? "").trim();
    if (!raw) return null;

    return realmToCategory[raw] ?? realmToCategory[raw.toLowerCase()] ?? null;
};

export const getRealmCategoryName = (category: string, t?: GetLanguageStaring): string => {
    if (category === "self_platform") {
        return getGamePlatformLabel("self_platform", t);
    }

    return realmCategoryToRealmName[category] || getGamePlatformLabel(category, t);
};

export const getPlayerRealmTitle = (
    realm?: string | null,
    t?: GetLanguageStaring
): string => {
    const raw = (realm ?? "").trim();
    if (!raw) return "";

    const lower = raw.toLowerCase();
    if (lower === "127.0.0.1" || lower === "other") {
        return t
            ? t("gameListPlayerItemPlayerOtherPlatform")
            : LanguageData.gameListPlayerItemPlayerOtherPlatform;
    }

    const category = resolveRealmCategory(raw);
    if (category) {
        return getRealmCategoryName(category, t);
    }

    return getGamePlatformLabel(raw, t);
};

const categoryOrder = [
    "all",
    "lobby",
    "started",
    "realm",
    "other",
    "patch",
];

const platformOrder = [
    "connector",
    "self_platform",
    "iccup",
    "ozbnet",
    "rubattlenet",
    "europebattlenet",
    "eurobattlenet",
];

const compareByType = (a: OnlineStatsRow, b: OnlineStatsRow) => {
    return categoryOrder.indexOf(a.categoryType) - categoryOrder.indexOf(b.categoryType);
};

const getPlatformOrderIndex = (categoryArgument: string) => {
    const index = platformOrder.indexOf(categoryArgument);
    return index === -1 ? platformOrder.length : index;
};

const compareByRealmType = (a: OnlineStatsRow, b: OnlineStatsRow) => {
    return getPlatformOrderIndex(a.categoryArgument) - getPlatformOrderIndex(b.categoryArgument);
};

const compareByPatchType = (a: OnlineStatsRow, b: OnlineStatsRow) => {
    return b.playersCount - a.playersCount;
};

export const statsRowComparator = (a: OnlineStatsRow, b: OnlineStatsRow) => {
    let secondOrder;

    if (a.categoryType === "patch" && b.categoryType === "patch") {
        secondOrder = compareByPatchType;
    } else if (a.categoryType === "realm" && b.categoryType === "realm") {
        secondOrder = compareByRealmType;
    }

    return (
        compareByType(a, b) ||
        (secondOrder ? secondOrder(a, b) : 0)
    );
};
