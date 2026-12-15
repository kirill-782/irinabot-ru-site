import {
    getPlayerRealmTitle,
    getRealmCategoryName,
    OnlineStatsRow,
    resolveRealmCategory,
    statsRowComparator,
} from "./PvpGNConfig";

describe("PvpGNConfig", () => {
    test("resolves both new game_platform codes and legacy WebSocket realms", () => {
        expect(resolveRealmCategory("iccup")).toBe("iccup");
        expect(resolveRealmCategory("178.218.214.114")).toBe("iccup");
        expect(resolveRealmCategory("rubattle_net")).toBe("rubattlenet");
        expect(resolveRealmCategory("Rubattle.net")).toBe("rubattlenet");
        expect(resolveRealmCategory("self_platform")).toBe("self_platform");
        expect(resolveRealmCategory("connector")).toBe("connector");
        expect(resolveRealmCategory("pvpgn.onligamez.ru")).toBe("ozbnet");
        expect(resolveRealmCategory("europebattle_net")).toBe("europebattlenet");
        expect(resolveRealmCategory("EUROPEBATTLE_NET")).toBe("europebattlenet");
        expect(resolveRealmCategory("w3.europebattle.net")).toBe("europebattlenet");
        expect(resolveRealmCategory("W3.Europebattle.Net")).toBe("europebattlenet");
        expect(resolveRealmCategory("eurobattle_net")).toBe("eurobattlenet");
        expect(resolveRealmCategory("EUROBATTLE_NET")).toBe("eurobattlenet");
        expect(resolveRealmCategory("server.eurobattle.net")).toBe("eurobattlenet");
        expect(resolveRealmCategory("Server.Eurobattle.Net")).toBe("eurobattlenet");

        // other и 127.0.0.1 попадают в категорию "other" статистики онлайна
        expect(resolveRealmCategory("other")).toBeNull();
        expect(resolveRealmCategory("127.0.0.1")).toBeNull();
        expect(resolveRealmCategory("")).toBeNull();
    });

    test("formats player realm tooltips for new and legacy values", () => {
        expect(getPlayerRealmTitle("iccup")).toBe("iCCup");
        expect(getPlayerRealmTitle("178.218.214.114")).toBe("iCCup");
        expect(getPlayerRealmTitle("connector")).toBe("IrInA Connector");
        expect(getPlayerRealmTitle("rubattle_net")).toBe("RuBattle.Net");
        expect(getPlayerRealmTitle("Rubattle.net")).toBe("RuBattle.Net");
        expect(getPlayerRealmTitle("europebattle_net")).toBe("Europebattle.net");
        expect(getPlayerRealmTitle("w3.europebattle.net")).toBe("Europebattle.net");
        expect(getPlayerRealmTitle("W3.Europebattle.Net")).toBe("Europebattle.net");
        expect(getPlayerRealmTitle("eurobattle_net")).toBe("EuroBattle.Net");
        expect(getPlayerRealmTitle("server.eurobattle.net")).toBe("EuroBattle.Net");
        expect(getPlayerRealmTitle("self_platform")).toBe("IrInA (своя платформа)");
        expect(getPlayerRealmTitle("other")).toBe("Игрок другой платформы");
        expect(getPlayerRealmTitle("127.0.0.1")).toBe("Игрок другой платформы");
        expect(getPlayerRealmTitle("future_platform")).toBe("future_platform");
        expect(getRealmCategoryName("self_platform")).toBe("IrInA (своя платформа)");
        expect(getRealmCategoryName("europebattlenet")).toBe("Europebattle.net");
        expect(getRealmCategoryName("eurobattlenet")).toBe("EuroBattle.Net");
    });

    test("sorts realm rows in OnlineStats by categoryArgument according to platformOrder", () => {
        const rows: OnlineStatsRow[] = [
            { categoryType: "realm", categoryArgument: "eurobattlenet", lobbyCount: 0, playersCount: 2 },
            { categoryType: "realm", categoryArgument: "iccup", lobbyCount: 0, playersCount: 5 },
            { categoryType: "realm", categoryArgument: "connector", lobbyCount: 0, playersCount: 10 },
            { categoryType: "realm", categoryArgument: "europebattlenet", lobbyCount: 0, playersCount: 6 },
            { categoryType: "realm", categoryArgument: "self_platform", lobbyCount: 0, playersCount: 3 },
            { categoryType: "realm", categoryArgument: "rubattlenet", lobbyCount: 0, playersCount: 4 },
        ];

        const sorted = [...rows].sort(statsRowComparator).map((r) => r.categoryArgument);

        expect(sorted).toEqual([
            "connector",
            "self_platform",
            "iccup",
            "rubattlenet",
            "europebattlenet",
            "eurobattlenet",
        ]);
    });
});
