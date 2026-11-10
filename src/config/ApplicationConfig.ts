const isProduction = process.env.NODE_ENV === "production";

//const wsHost = window.location.host === "irinabot.com" ?  "irinabot.com" :  "ghost.services.irinabot.ru"

const wsHost = window.location.host === "irinabot.com" ?  "irinabot.com" :  "irinabot.ru"

export const WEBSOCKET_ENDPOINT = isProduction
     ? "wss://" + window.location.host + "/ghost/"
     : "wss://ghost.services.irinabot.ru/ghost/";


//export const    WEBSOCKET_ENDPOINT = "ws://127.0.0.1:3698/"

export const CONNECTOR_WEBSOCKET_ENDPOINT = "ws://127.0.0.1:8148/";
export const DEFAULT_THEME = "light";

export const SITE_TITLE = "IrInA Host Bot";

// Боты (ownerBot.id из GET /v1/games), чьи игры приходят в список по сокету.
// Их игры из REST в общий список не добавляются: сокет свежее, а REST отстаёт
// на несколько секунд и вернул бы уже закрытые лобби.
export const GAME_LIST_WEBSOCKET_BOT_IDS = ["1"];

// Фичатогл: показывать действие NOTIFY в списке действий уровня градации банлиста.
// Пока бекенд с NOTIFY не раскатан в прод — держим выключенным (уровень скрыт из дропдауна).
export const BANLIST_NOTIFY_ACTION_ENABLED = false;

