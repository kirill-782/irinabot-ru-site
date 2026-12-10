import { GAME_LIST_WEBSOCKET_BOT_IDS } from "../config/ApplicationConfig";
import { GameListItemOutWeb } from "../models/rest/Game";
import { GameListGame, GameListGameFlags, GameListPlayer } from "../models/websocket/ServerGameList";

const SLOT_STATUS_CLOSED = 1;

// Игры, которых нет в списке по сокету: их боты не входят в GAME_LIST_WEBSOCKET_BOT_IDS.
export const isRestOnlyGame = (game: GameListItemOutWeb) => !GAME_LIST_WEBSOCKET_BOT_IDS.includes(game.ownerBot?.id);

// Приводит игру из REST к формату списка по сокету.
export const restGameToGameListGame = (game: GameListItemOutWeb): GameListGame => {
    const gameFlags = new GameListGameFlags(0);

    gameFlags.started = !!game.started;
    gameFlags.hasPassword = !!game.passwordRequired;
    gameFlags.canJoinAsObserver = !!game.observerMode;
    gameFlags.hasOtherGame = !!game.ownerBot?.external;

    // Сокет не присылает закрытые слоты, а пустой слот передаёт игроком с пустым ником.
    const players: GameListPlayer[] = (game.slots || [])
        .filter((slot) => slot.status !== SLOT_STATUS_CLOSED)
        .map((slot) => {
            const name = slot.player?.name || "";
            const rawRealm = slot.player?.realm?.trim() || "";
            // В новом контракте REST у игрока с коннектора (id > 0) поля slot.player.realm нет,
            // у игрока с сервера (id == 0) приходит код из словаря game_platform.
            const realm = name && !rawRealm ? "connector" : rawRealm;

            return {
                // null при скрытых цветах слотов: неизвестный цвет отрисуется без цветового класса
                colour: slot.color ?? -1,
                name,
                realm,
                comment: "",
            };
        });

    return {
        name: game.name || "",
        gameFlags,
        gameVersion: game.gameVersion || "",
        mapId: game.mapId || 0,
        gamePosition: 0,
        // gameCounter сокета беззнаковый, поэтому отрицательный id с ним не пересекается
        gameCounter: -game.id,
        gameTicks: game.gameTicks || 0,
        creatorID: Number(game.creatorUserId) || 0,
        iccupHost: game.externalAccount || "",
        maxPlayers: players.length,
        orderID: 0,
        players,
        restGame: {
            id: game.id,
            ownerBotName: game.ownerBot?.botProjectName || "",
        },
    };
};
