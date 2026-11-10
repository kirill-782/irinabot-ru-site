import { fromByteArray } from "base64-js";
import { toast } from "@kokomi/react-semantic-toasts";
import copy from "clipboard-copy";
import { GameWithTokenOutWeb } from "../models/rest/Game";
import { ServerUDPAnswer } from "../models/websocket/ServerUDPAnswer";
import { ConnectorWebsocket } from "../services/ConnectorWebsocket";

// Добавление игры в коннектор ссылкой irina://addgame?… Параметры читает коннектор
// (IrinaConnectorGui, MainWindow.xaml.cs): байтовые поля — base64, числа — десятичные uint32,
// а отсутствующий ключ для него ошибка.

function timeout(time: number) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            reject(timeout);
        }, time);
    });
}

export const udpAnswerToAddGameParams = (gameData: ServerUDPAnswer) => {
    const gameParams = new URLSearchParams();

    gameParams.append("token", gameData.token);
    gameParams.append("hostCounter", gameData.hostCounter.toString());
    gameParams.append("entryKey", gameData.entryKey.toString());
    gameParams.append("connectPort", gameData.connectPort.toString());
    gameParams.append("connectHost", gameData.connectHost);
    gameParams.append("gameName", gameData.gameName);
    gameParams.append("mapGameFlags", fromByteArray(Uint8Array.from(gameData.mapGameFlags)));
    gameParams.append("mapWidth", fromByteArray(Uint8Array.from(gameData.mapWidth)));
    gameParams.append("mapHeight", fromByteArray(Uint8Array.from(gameData.mapHeight)));
    gameParams.append("mapCrc", fromByteArray(Uint8Array.from(gameData.mapCrc)));
    gameParams.append("mapPath", gameData.mapPath);
    gameParams.append("hostName", gameData.hostName);
    gameParams.append("mapFileSha1", fromByteArray(Uint8Array.from(gameData.mapFileSha1)));
    gameParams.append("version", gameData.version);
    gameParams.append("maxPlayers", gameData.maxPlayers.toString());
    gameParams.append("broadcast", gameData.broadcast.toString());

    if (gameData.broadcast) {
        gameParams.append("productId", fromByteArray(Uint8Array.from(gameData.productId)));
        gameParams.append("versionPrefix", fromByteArray(Uint8Array.from(gameData.versionPrefix)));
    } else if (gameData.broadcast === false) gameParams.append("domain", gameData.domain);

    gameParams.append("mapGameType", gameData.mapGameType.toString());

    return gameParams;
};

// Ширину и высоту карты бот присылает в REST десятичным числом («128»), а коннектор ждёт
// 2 байта uint16 little-endian в base64, как их кладёт хостбот (UTIL_CreateByteArray(uint16, false)).
// Значение не из цифр считаем уже закодированным и передаём как есть.
const mapSizeToBase64 = (value: string) => {
    if (!/^\d+$/.test(value)) return value;

    const size = Number(value);

    return fromByteArray(Uint8Array.of(size & 0xff, (size >> 8) & 0xff));
};

const REQUIRED_REST_FIELDS: (keyof GameWithTokenOutWeb)[] = [
    "hostCounter",
    "entryKey",
    "connectPort",
    "connectHost",
    "name",
    "mapGameFlags",
    "mapWidth",
    "mapHeight",
    "mapCrc",
    "mapPath",
    "hostName",
    "mapFileSha1",
    "maxPlayers",
    "broadcast",
    "mapGameType",
];

// Те же параметры, что и из ответа сокета, но из GET /v1/games/{id}. Остальные байтовые поля
// REST уже отдаёт в base64.
export const restGameToAddGameParams = (game: GameWithTokenOutWeb) => {
    const missing = REQUIRED_REST_FIELDS.filter((field) => game[field] === undefined || game[field] === null);

    if (game.broadcast && (!game.productId || !game.versionPrefix)) missing.push("productId", "versionPrefix");

    if (missing.length > 0) throw new Error(`В ответе GET /v1/games/${game.id} нет полей: ${missing.join(", ")}`);

    const gameParams = new URLSearchParams();

    // Токен приходит только пользователям с ником, но ключ коннектору нужен всегда
    gameParams.append("token", game.token || "");
    // В REST это int32, а коннектор разбирает uint32
    gameParams.append("hostCounter", (game.hostCounter >>> 0).toString());
    gameParams.append("entryKey", (game.entryKey >>> 0).toString());
    gameParams.append("connectPort", game.connectPort.toString());
    gameParams.append("connectHost", game.connectHost);
    gameParams.append("gameName", game.name);
    gameParams.append("mapGameFlags", game.mapGameFlags);
    gameParams.append("mapWidth", mapSizeToBase64(game.mapWidth));
    gameParams.append("mapHeight", mapSizeToBase64(game.mapHeight));
    gameParams.append("mapCrc", game.mapCrc);
    gameParams.append("mapPath", game.mapPath);
    gameParams.append("hostName", game.hostName);
    gameParams.append("mapFileSha1", game.mapFileSha1);
    gameParams.append("version", game.gameVersion || "");
    gameParams.append("maxPlayers", game.maxPlayers.toString());
    gameParams.append("broadcast", game.broadcast.toString());

    if (game.broadcast) {
        gameParams.append("productId", game.productId);
        gameParams.append("versionPrefix", game.versionPrefix);
    } else gameParams.append("domain", game.domain || "");

    gameParams.append("mapGameType", game.mapGameType.toString());

    return gameParams;
};

export const sendGameToConnector = (
    gameParams: URLSearchParams,
    connectorSocket: ConnectorWebsocket,
    linkCopyMode: boolean
) => {
    const url = "irina://addgame?" + gameParams.toString();

    console.log(url);

    if (linkCopyMode) {
        copy(url)
            .then(() => {
                toast({
                    title: "Ссылка скопирована",
                    icon: "check",
                    time: 15000,
                    color: "green",
                    description: "Ссылка на игру скопирована. Вставьте её в коннектор",
                });
            })
            .catch((e) => {
                toast({
                    title: "Ошибка при копировании ссылки",
                    icon: "x",
                    time: 15000,
                    color: "red",
                    description: "Ошибка при копировании ссылки",
                });
            });
    } else {
        if (connectorSocket.isConnected() && connectorSocket.version == 7) {
            connectorSocket.send(Uint8Array.from([2, ...new TextEncoder().encode(url), 0]));

            toast({
                title: "Запрос на добвление отправлен",
                icon: "check",
                time: 15000,
                color: "green",
                description: "Проверьте появилась ли игра в консольном коннекторе",
            });
        } else {
            const addGameResponse = fetch("http://127.0.0.1:44771/addgame?" + gameParams.toString());
            const result = Promise.race([addGameResponse, timeout(1000)]);

            result
                .then((result: Awaited<typeof addGameResponse>) => {
                    if (result.status === 200) {
                        toast({
                            title: "Игра добавлена",
                            icon: "check",
                            time: 15000,
                            color: "green",
                            description: "Разверните коннектор, чтобы продолжить",
                        });
                    }
                })
                .catch((e) => {
                    console.log("xD", e);
                    document.location.href = url;

                    toast({
                        title: "Запрос на добвление отправлен",
                        icon: "check",
                        time: 15000,
                        color: "green",
                        description: "Проверьте появилась ли игра в коннекторе",
                    });
                });
        }
    }

    if (connectorSocket.isConnected() && connectorSocket.version != 7) {
        toast({
            title: "Мы обновили коннектор",
            icon: "warning",
            time: 15000,
            color: "orange",
            description:
                "Мы заметили, что у вас запущен старый коннектор. Если у вас не получается добавить игру - обновите коннектор",
        });
    }
};
