// Лобби: GET /v1/games и GET /v1/games/{id} (openApi.yml §GameController).
// Временные поля — epoch millis.

export interface BotInfoOutWeb {
    id?: string;
    botProjectName?: string;
    external?: boolean;
}

export interface SlotOutPlayerWeb {
    // id пользователя IrinaBot у игрока с коннектора, 0 — игрок с сервера
    id?: number;
    name?: string;
    // Код платформы игрока с сервера (GamePlatformCode); у игрока с коннектора поля нет
    realm?: string | null;
}

export interface SlotOutWeb {
    // null, если включён режим hideSlotColors
    color?: number | null;
    status?: number;
    // null у пустого слота (в спецификации nullable не указан, но сервер присылает именно null)
    player?: SlotOutPlayerWeb | null;
}

export interface GameBase {
    name?: string;
    mapId?: number;
    ownerBot?: BotInfoOutWeb;
    creatorUserId?: string | null;
    gameVersion?: string;
    externalAccount?: string | null;
    started?: boolean;
    observerMode?: boolean;
    slots?: SlotOutWeb[];
    gameTicks?: number;
    isAutohost?: boolean;
    localId?: string;
    createdAt?: number | null;
    updatedAt?: number | null;
    startedAt?: number | null;
}

export interface GameExtended {
    mapGameType?: number;
    mapGameFlags?: string;
    mapPath?: string;
    mapWidth?: string;
    mapHeight?: string;
    mapCrc?: string;
    mapFileSha1?: string;
    mapSha1?: string;
    highlighted?: boolean;
    bucket?: number;
    domain?: string | null;
    entryKey?: number;
    versionPrefix?: string | null;
    broadcast?: boolean;
    maxPlayers?: number;
    productId?: string | null;
    hostCounter?: number;
    hostName?: string;
    connectPort?: number;
    connectHost?: string;
}

// Ответ GET /v1/games: id + Base + hostHash + passwordRequired (без Extended и token).
export interface GameListItemOutWeb extends GameBase {
    id: number;
    // int64 за пределами Number.MAX_SAFE_INTEGER: после JSON.parse значение округлено,
    // сравнивать с точным значением или отправлять обратно на сервер его нельзя.
    hostHash?: number;
    passwordRequired?: boolean;
}

// Ответ GET /v1/games/{id}: id + Base + Extended + token.
export interface GameWithTokenOutWeb extends GameBase, GameExtended {
    id: number;
    // Приходит только пользователям с непустым nickname
    token?: string | null;
}

export interface GameListFilters {
    // Идентификатор бота-владельца
    botId?: number;
    started?: boolean;
    mapId?: number;
    gameVersions?: string[];
}
