import {
    buildGamePlatformOptions,
    DEFAULT_GAME_PLATFORMS,
    getDefaultGamePlatform,
    getGamePlatformLabel,
    isKnownGamePlatform,
    isSelfPlatform,
    SELF_PLATFORM_CODE,
} from "./GamePlatforms";
import { normalizeGamePlatformsResponse } from "../hooks/useGamePlatformsCache";
import { subjectString } from "./BanlistUtils";

describe("GamePlatforms utilities", () => {
    test("formats known game_platform codes and preserves unknown codes", () => {
        expect(getGamePlatformLabel("iccup")).toBe("iCCup");
        expect(getGamePlatformLabel("rubattle_net")).toBe("RuBattle.Net");
        expect(getGamePlatformLabel("europebattle_net")).toBe("Europebattle.net");
        expect(getGamePlatformLabel("EUROPEBATTLE_NET")).toBe("Europebattle.net");
        expect(getGamePlatformLabel("eurobattle_net")).toBe("EuroBattle.Net");
        expect(getGamePlatformLabel("EUROBATTLE_NET")).toBe("EuroBattle.Net");
        expect(getGamePlatformLabel("self_platform")).toBe("IrInA (своя платформа)");
        expect(getGamePlatformLabel("other")).toBe("Другая платформа");
        expect(getGamePlatformLabel("future_realm")).toBe("future_realm");
        expect(getGamePlatformLabel("")).toBe("");
        expect(getGamePlatformLabel(null)).toBe("");
    });

    test("exposes sorted fallback DEFAULT_GAME_PLATFORMS matching GET /v1/game-platforms", () => {
        expect(DEFAULT_GAME_PLATFORMS).toEqual([
            "eurobattle_net",
            "europebattle_net",
            "iccup",
            "other",
            "rubattle_net",
            "self_platform",
        ]);
    });

    test("selects default platform preferring iccup, skipping hidden platforms, otherwise first entry", () => {
        expect(getDefaultGamePlatform(DEFAULT_GAME_PLATFORMS)).toBe("iccup");
        expect(getDefaultGamePlatform(["self_platform", "other", "rubattle_net"])).toBe("other");
        expect(getDefaultGamePlatform(["other", "rubattle_net"])).toBe("other");
        expect(getDefaultGamePlatform([])).toBe("iccup");
    });

    test("checks membership with trim and case-insensitive normalization", () => {
        expect(isKnownGamePlatform("  ICCUP ", DEFAULT_GAME_PLATFORMS)).toBe(true);
        expect(isKnownGamePlatform("europebattle_net", DEFAULT_GAME_PLATFORMS)).toBe(true);
        expect(isKnownGamePlatform("  EUROBATTLE_NET ", DEFAULT_GAME_PLATFORMS)).toBe(true);
        expect(isKnownGamePlatform("other", DEFAULT_GAME_PLATFORMS)).toBe(true);
        expect(isKnownGamePlatform("self_platform", DEFAULT_GAME_PLATFORMS)).toBe(true);
        expect(isKnownGamePlatform("I", DEFAULT_GAME_PLATFORMS)).toBe(false);
        expect(isKnownGamePlatform("", DEFAULT_GAME_PLATFORMS)).toBe(false);
    });

    test("detects self_platform case-insensitively", () => {
        expect(SELF_PLATFORM_CODE).toBe("self_platform");
        expect(isSelfPlatform("self_platform")).toBe(true);
        expect(isSelfPlatform("  SELF_PLATFORM ")).toBe(true);
        expect(isSelfPlatform("iccup")).toBe(false);
        expect(isSelfPlatform("")).toBe(false);
        expect(isSelfPlatform(null)).toBe(false);
    });

    test("builds dropdown options hiding self_platform and preserves legacy value at top with warning label", () => {
        const options = buildGamePlatformOptions(
            [
                "eurobattle_net",
                "europebattle_net",
                "iccup",
                "other",
                "rubattle_net",
                "self_platform",
                "custom_net",
            ],
            undefined,
            "I"
        );

        expect(options[0]).toEqual({
            key: "legacy:I",
            value: "I",
            text: "I (устаревшее значение)",
            description: undefined,
        });
        expect(options[1]).toEqual({
            key: "eurobattle_net",
            value: "eurobattle_net",
            text: "EuroBattle.Net",
            description: "eurobattle_net",
        });
        expect(options[2]).toEqual({
            key: "europebattle_net",
            value: "europebattle_net",
            text: "Europebattle.net",
            description: "europebattle_net",
        });
        expect(options[3]).toEqual({
            key: "iccup",
            value: "iccup",
            text: "iCCup",
            description: "iccup",
        });
        expect(options.find((o) => o.value === "self_platform")).toBeUndefined();
        expect(options.find((o) => o.value === "custom_net")).toEqual({
            key: "custom_net",
            value: "custom_net",
            text: "custom_net",
            description: undefined,
        });
    });

    test("preserves existing self_platform currentValue without legacy warning label", () => {
        const options = buildGamePlatformOptions(
            ["iccup", "other", "rubattle_net", "self_platform"],
            undefined,
            "self_platform"
        );

        expect(options[0]).toEqual({
            key: "legacy:self_platform",
            value: "self_platform",
            text: "IrInA (своя платформа)",
            description: "self_platform",
        });
    });

    test("normalizes GET /v1/game-platforms payload and rejects empty/invalid payloads", () => {
        expect(normalizeGamePlatformsResponse([" ICCUP ", "other", "iccup", "", 123])).toEqual([
            "iccup",
            "other",
        ]);
        expect(normalizeGamePlatformsResponse([])).toBeNull();
        expect(normalizeGamePlatformsResponse(null)).toBeNull();
    });

    test("subjectString renders readable PvPGN platform labels", () => {
        expect(
            subjectString({ matchPvpgnRealm: "rubattle_net", matchPvpgnName: "Player1" })
        ).toBe("RuBattle.Net / Player1");
        expect(
            subjectString({ matchPvpgnRealm: "europebattle_net", matchPvpgnName: "PlayerEU" })
        ).toBe("Europebattle.net / PlayerEU");
        expect(
            subjectString({ matchPvpgnRealm: "eurobattle_net", matchPvpgnName: "PlayerEB" })
        ).toBe("EuroBattle.Net / PlayerEB");
        expect(
            subjectString({ matchPvpgnRealm: "iccup", matchPvpgnName: "Player2" })
        ).toBe("iCCup / Player2");
        expect(
            subjectString({ matchPvpgnRealm: "other", matchPvpgnName: "Player3" })
        ).toBe("Другая платформа / Player3");
        expect(
            subjectString({ matchPvpgnRealm: "custom_realm", matchPvpgnName: "Player4" })
        ).toBe("custom_realm / Player4");
        expect(
            subjectString({ matchPvpgnRealm: "self_platform", matchPvpgnName: "BadNick" })
        ).toBe("По нику: BadNick");
        expect(
            subjectString({ matchPvpgnRealm: " SELF_PLATFORM ", matchPvpgnName: "BadNick" })
        ).toBe("По нику: BadNick");
    });
});
