import { restGameToGameListGame } from "./RestGameList";

describe("restGameToGameListGame", () => {
    test("maps connector player without realm to connector and preserves server platform codes", () => {
        const game = restGameToGameListGame({
            id: 42,
            name: "DotA #1",
            slots: [
                {
                    color: 0,
                    status: 2,
                    player: { id: 100500, name: "ConnectorPlayer" },
                },
                {
                    color: 1,
                    status: 2,
                    player: { id: 100501, name: "ConnectorNullRealm", realm: null },
                },
                {
                    color: 2,
                    status: 2,
                    player: { id: 0, name: "IccupPlayer", realm: "iccup" },
                },
                {
                    color: 3,
                    status: 2,
                    player: { id: 0, name: "OtherPlayer", realm: "other" },
                },
                {
                    color: 4,
                    status: 0,
                    player: null,
                },
                {
                    color: 5,
                    status: 1,
                    player: null,
                },
            ],
        });

        expect(game.players).toEqual([
            { colour: 0, name: "ConnectorPlayer", realm: "connector", comment: "" },
            { colour: 1, name: "ConnectorNullRealm", realm: "connector", comment: "" },
            { colour: 2, name: "IccupPlayer", realm: "iccup", comment: "" },
            { colour: 3, name: "OtherPlayer", realm: "other", comment: "" },
            { colour: 4, name: "", realm: "", comment: "" },
        ]);
    });
});
