import { createContext } from "react";
import { GetLanguageStaring } from "../hooks/useLanguage";
import { Category } from "../models/rest/Category";
import { Map } from "../models/rest/Map";
import { AccessListRecord } from "../models/websocket/ServerAccessList";
import { AdminListApplicationAdministratorService } from "../services/AdminListApplicationAdministratorService";
import { AdminListService } from "../services/AdminListService";
import { BanlistService } from "../services/BanlistService";
import { EntitlementService } from "../services/EntitlementService";
import { GameService } from "../services/GameService";
import { HostPresetService } from "../services/HostPresetService";
import { ConnectorWebsocket } from "../services/ConnectorWebsocket";
import { GHostWebSocket } from "../services/GHostWebsocket";
import { MapDownloaderService } from "../services/MapDownloaderService";
import { MapService } from "../services/MapService";
import { MapUploaderService } from "../services/MapUploaderService";
import { RedeemCodeService } from "../services/RedeemCodeService";
import { UpdaterService } from "../services/UpdaterService";
import { UserNicknameService } from "../services/UserNicknameService";
import { WikiService } from "../services/WikiService";
import { AccessMaskHolder } from "../utils/AccessMaskHolder";
import { ApiTokenHolder } from "../utils/ApiTokenHolder";
import { ServerWebsocketConnectStats } from "../models/websocket/ServerWebsocketConnectStats";
import { ServerUserAuth } from "./../models/websocket/ServerUserAuth";
import { LanguageRepository } from "../localization/Lang";
import { FeatureFlagData, FeatureFlagRepository } from "../config/FeatureFlags";

// Socket Context

export type WebsocketContextType = {
    ghostSocket: GHostWebSocket;
    isGHostSocketConnected: boolean;
    connectorSocket: ConnectorWebsocket;
    isConnectorSocketConnected: boolean;
};

export const WebsocketContext = createContext<WebsocketContextType>(null);

// Config Context

export type SelectUserFunctionHolder = {
    selectUser: (nickname: string) => void;
};

export type AppRuntimeSettingsContextType = {
    gameList: {
        locked: boolean;
        setLocked: (locked: ((locked: boolean) => boolean) | boolean) => void;
    };
    linkCopyMode: {
        copy: boolean;
        setCopy: (locked: ((locked: boolean) => boolean) | boolean) => void;
    };
    chat: {
        selectUser: SelectUserFunctionHolder;
        setSelectUser: React.Dispatch<SelectUserFunctionHolder>;
    };
    language: {
        getString: GetLanguageStaring;
        selectLanguage: React.Dispatch<string>;
        currentLocale: string;
        languageRepository: LanguageRepository;
    };
};

export const AppRuntimeSettingsContext = createContext<AppRuntimeSettingsContextType>(null);

// Feature flags context
//
// Фичафлаги из GET /v1/features/webapp поверх запечённого FeatureFlagData (config/FeatureFlags).
// Грузятся до старта сайта и дальше не меняются.

export const FeatureFlagContext = createContext<FeatureFlagRepository>(FeatureFlagData);

// Site online stats context
//
// Держим статистику соединений отдельно от AppRuntimeSettingsContext: сервер
// присылает ServerWebsocketConnectStats раз в ~5с, и если хранить её в общем
// контексте/в состоянии App, перерисовывается всё дерево. Отдельный контекст
// ограничивает ре-рендер только реальными потребителями статистики.

export const SiteOnlineStatsContext = createContext<ServerWebsocketConnectStats | null>(null);

// Auth Context

export type AuthCredentials = {
    type: number;
    token: string;
};

export type AuthData = {
    currentAuth: ServerUserAuth;
    authCredentials: AuthCredentials;
    forceLogin: boolean;
    apiToken: ApiTokenHolder;
    accessMask: AccessMaskHolder;
};

// Actions

type SaveCredentialsActionType = {
    action: "saveCredentials";
    payload: AuthCredentials;
};

type SaveAuthActionType = {
    action: "saveAuth";
    payload: ServerUserAuth;
};

type SaveTokenActionType = {
    action: "saveToken";
    payload: string;
};

type SaveAccessMask = {
    action: "saveAccessMask";
    payload: AccessListRecord[];
};

type ClearCredentialsActionType = {
    action: "clearCredentials";
};

type ClearAuthActionType = {
    action: "clearAuth";
};

type SetForcehActionType = {
    action: "setForce";
    payload: boolean;
};

export type AuthAction =
    | SaveAuthActionType
    | SaveCredentialsActionType
    | SaveTokenActionType
    | SaveAccessMask
    | ClearCredentialsActionType
    | ClearAuthActionType
    | SetForcehActionType;

export type AuthContextType = {
    dispatchAuth: React.Dispatch<AuthAction>;
    auth: AuthData;
};

export const AuthContext = createContext<AuthContextType>(null);

// RestApi context

export type RestContextType = {
    adminListApi: AdminListService;
    adminListAppAdminApi: AdminListApplicationAdministratorService;
    banlistApi: BanlistService;
    entitlementApi: EntitlementService;
    gameApi: GameService;
    mapDownloader: MapDownloaderService;
    mapUploader: MapUploaderService;
    mapsApi: MapService;
    redeemApi: RedeemCodeService;
    updaterApi: UpdaterService;
    hostPresetApi: HostPresetService;
    userNicknameApi: UserNicknameService;
    wikiApi: WikiService;
};

export const RestContext = createContext<RestContextType>(null);

// Cache Context

export const CacheContext = createContext<CacheContextType>(null);

export type CachedConnetcorIds = { [key: number]: string };

interface CacheContextType {
    cachedConnectorIds: CachedConnetcorIds;
    cacheConnectorIdsDispatcher: React.Dispatch<CacheConnectorIdAction>;

    cachedCategories: Category[];
    cacheCategories: () => void;

    cachedVersions: string[];
    cacheVersions: () => void;

    cachedGamePlatforms: string[];
    cacheGamePlatforms: () => void;
}

type CacheConnectorId = {
    action: "cache";
    payload: {
        [key: number]: string;
    };
};

type RemoveConnectorId = {
    action: "remove";
    payload: number[];
};

type ClearConnectorId = {
    action: "clear";
};

export type CacheConnectorIdAction = ClearConnectorId | RemoveConnectorId | CacheConnectorId;

// Map Context

export type MapContextType = {
    map: Map;
    setMap: React.Dispatch<Map>;
};

export const MapContext = createContext<MapContextType>(null);
