import Axios, { AxiosRequestConfig } from "axios";
import { GameListFilters, GameListItemOutWeb, GameWithTokenOutWeb } from "../models/rest/Game";
import { RequestOptions } from "./MapService";

// Обёртка над GameController (openApi.yml §GameController), только чтение лобби.
// Обязательный по спецификации User-Agent браузер подставляет сам, из JS его не задать.
export class GameService {
    public defaultConfig: AxiosRequestConfig;

    constructor(defaultConfig?: AxiosRequestConfig) {
        this.defaultConfig = defaultConfig || {};
    }

    public getGames = async (filters?: GameListFilters, options?: RequestOptions) => {
        let request: AxiosRequestConfig = {
            ...this.defaultConfig,
            url: "/v1/games",
            method: "GET",
            params: this.toQueryParams(filters),
        };

        request = this.appendOptions(request, options);

        const response = await Axios.request<GameListItemOutWeb[]>(request);

        return response.data;
    };

    // password уходит в заголовке X-Lobby-Password и нужен для лобби с passwordRequired.
    public getGame = async (id: number, password?: string, options?: RequestOptions) => {
        let request: AxiosRequestConfig = {
            ...this.defaultConfig,
            url: `/v1/games/${id}`,
            method: "GET",
            headers: {
                ...this.defaultConfig.headers,
                ...(password ? { "X-Lobby-Password": password } : {}),
            },
        };

        request = this.appendOptions(request, options);

        const response = await Axios.request<GameWithTokenOutWeb>(request);

        return response.data;
    };

    // Справочник допустимых кодов платформ (GET /v1/game-platforms, openApi.yml §GamePlatformController).
    public getGamePlatforms = async (options?: RequestOptions) => {
        let request: AxiosRequestConfig = {
            ...this.defaultConfig,
            url: "/v1/game-platforms",
            method: "GET",
        };

        request = this.appendOptions(request, options);

        const response = await Axios.request<string[]>(request);

        return response.data;
    };

    // axios 0.x сериализует массив как gameVersions[]=…, и Tomcat отвечает на такой запрос 400.
    // API ждёт повторяющийся ключ: gameVersions=a&gameVersions=b.
    private toQueryParams(filters: GameListFilters = {}) {
        const params = new URLSearchParams();

        Object.entries(filters).forEach(([key, value]) => {
            if (value === undefined || value === null) return;

            (Array.isArray(value) ? value : [value]).forEach((item) => params.append(key, String(item)));
        });

        return params;
    }

    private appendOptions(request: AxiosRequestConfig, options?: RequestOptions) {
        if (!options) return request;

        request.onUploadProgress = options.onUploadProgress;
        request.onDownloadProgress = options.onDownloadProgress;
        request.signal = options.signal;

        return request;
    }
}
