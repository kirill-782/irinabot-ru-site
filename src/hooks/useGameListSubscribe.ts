import { useCallback, useContext, useEffect, useRef } from "react";
import { RestContext } from "../context";
import { DEFAULT_GAME_LIST } from "../models/websocket/HeaderConstants";
import { GameListGame, GameListGameFlags, ServerGameList } from "../models/websocket/ServerGameList";
import { GHostPackageEvent, GHostWebSocket } from "./../services/GHostWebsocket";
import { ClientGameListConverter, GAMELIST_FILTER_STARTED } from "../models/websocket/ClientGameList";
import { FilterSettings } from "./useGameListFilter";
import { isRestOnlyGame, restGameToGameListGame } from "../utils/RestGameList";

// Ответ REST весит десятки КБ (~80 КБ на 90 лобби), поэтому опрашиваем его реже сокета (3 с).
const REST_GAME_LIST_INTERVAL = 10000;

interface GameListSubscribeOptions {
    ghostSocket: GHostWebSocket;
    isGameListLocked: boolean;
    onGameList: (games: GameListGame[]) => void;
    filters?: FilterSettings;
    ignoreFocusCheck: boolean;
}

const replaceRules: Record<string, Partial<GameListGame>> = {
    WC3Game_9: {
        gameFlags: new GameListGameFlags(4),
        gamePosition: 1,
    },
    WC3Game_10: {
        gameFlags: new GameListGameFlags(4),
        gamePosition: 1,
    },
    "oz.ltdx20": {
        gameFlags: new GameListGameFlags(4),
        gamePosition: 1,
    },

    // Управляется balc99
    "WC3Game_17": {
        gameFlags: new GameListGameFlags(4),
        gamePosition: 1,
    },
};

// Ведёт два списка игр, из сокета и из REST, и отдаёт в onGameList их объединение.
// Из REST берутся только игры ботов, которых нет в сокете (см. isRestOnlyGame).
export const useGameListSubscribe = ({
    ghostSocket,
    isGameListLocked,
    onGameList,
    filters,
    ignoreFocusCheck,
}: GameListSubscribeOptions) => {
    const { gameApi } = useContext(RestContext);

    // null — список по сокету ещё не приходил. До него ничего не отдаём, иначе таблица
    // мигнёт одними REST-играми.
    const socketGamesRef = useRef<GameListGame[] | null>(null);
    const restGamesRef = useRef<GameListGame[]>([]);

    const onGameListRef = useRef(onGameList);
    onGameListRef.current = onGameList;

    const publishGameList = useCallback(() => {
        if (socketGamesRef.current === null) return;

        onGameListRef.current([...socketGamesRef.current, ...restGamesRef.current]);
    }, []);

    useEffect(() => {
        let intervalId;

        const sendGameListRequest = () => {
            if (ghostSocket.isConnected()) {
                let filterFlags = 0xffffffff;

                if (filters?.noLoadStarted) filterFlags &= ~GAMELIST_FILTER_STARTED;

                let clientGameListConverter = new ClientGameListConverter();
                ghostSocket.send(clientGameListConverter.assembly({ filters: filterFlags }));
            }
        };

        const trySendGameList = () => {
            if ((document.hasFocus() || ignoreFocusCheck) && !isGameListLocked) sendGameListRequest();
            else intervalId = setTimeout(trySendGameList, 500);
        };

        const onPackage = (event: GHostPackageEvent) => {
            if (event.detail.package.type === DEFAULT_GAME_LIST) {
                const gameList: ServerGameList = event.detail.package as ServerGameList;

                const replacedGames = gameList.games.map((i) => {
                    if (i.gameFlags.hasOtherGame) return { ...i, ...replaceRules[i.iccupHost] };

                    return i;
                });

                socketGamesRef.current = replacedGames;
                publishGameList();

                clearTimeout(intervalId);
                intervalId = setTimeout(trySendGameList, 3000);
            }
        };

        if (ghostSocket.isConnected()) {
            trySendGameList();
        }

        const onConnectOpen = () => sendGameListRequest();

        const onConnectClose = () => {
            clearTimeout(intervalId);
            intervalId = null;
        };

        ghostSocket.addEventListener("package", onPackage);
        ghostSocket.addEventListener("open", onConnectOpen);
        ghostSocket.addEventListener("close", onConnectClose);

        if (ghostSocket.isConnected()) trySendGameList();

        return () => {
            clearInterval(intervalId);

            ghostSocket.removeEventListener("package", onPackage);
            ghostSocket.removeEventListener("open", onConnectOpen);
            ghostSocket.removeEventListener("close", onConnectClose);
        };
    }, [ghostSocket, isGameListLocked, filters?.noLoadStarted, publishGameList, ignoreFocusCheck]);

    useEffect(() => {
        let timeoutId: ReturnType<typeof setTimeout> | undefined;
        let abort: AbortController | undefined;

        const loadRestGames = () => {
            abort = new AbortController();
            const { signal } = abort;

            gameApi
                .getGames(filters?.noLoadStarted ? { started: false } : undefined, { signal })
                .then((games) => games.filter(isRestOnlyGame).map(restGameToGameListGame))
                // Ошибка REST не ломает список: в нём остаются игры из сокета.
                .catch((): GameListGame[] => [])
                .then((restGames) => {
                    if (signal.aborted) return;

                    const hadRestGames = restGamesRef.current.length > 0;
                    restGamesRef.current = restGames;

                    if (hadRestGames || restGames.length > 0) publishGameList();

                    timeoutId = setTimeout(tryLoadRestGames, REST_GAME_LIST_INTERVAL);
                });
        };

        // Те же условия, что у сокета: вкладка в фокусе и список не заблокирован.
        const tryLoadRestGames = () => {
            if ((document.hasFocus() || ignoreFocusCheck) && !isGameListLocked) loadRestGames();
            else timeoutId = setTimeout(tryLoadRestGames, 500);
        };

        tryLoadRestGames();

        return () => {
            clearTimeout(timeoutId);
            abort?.abort();
        };
    }, [gameApi, isGameListLocked, filters?.noLoadStarted, ignoreFocusCheck, publishGameList]);
};
