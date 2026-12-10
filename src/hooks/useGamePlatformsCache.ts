import { useCallback, useRef, useState } from "react";
import { GameService } from "../services/GameService";
import { DEFAULT_GAME_PLATFORMS, normalizeGamePlatformCode } from "../utils/GamePlatforms";

type LoadStatus = "idle" | "loading" | "loaded" | "fallback";

export const normalizeGamePlatformsResponse = (data: unknown): string[] | null => {
    if (!Array.isArray(data)) return null;

    const seen = new Set<string>();
    const normalized: string[] = [];

    data.forEach((item) => {
        if (typeof item !== "string") return;
        const code = normalizeGamePlatformCode(item);
        if (!code || seen.has(code)) return;
        seen.add(code);
        normalized.push(code);
    });

    return normalized.length > 0 ? normalized : null;
};

export const useGamePlatformsCache = (gameApi: GameService): [string[], () => void] => {
    const statusRef = useRef<LoadStatus>("idle");
    const gameApiRef = useRef(gameApi);
    gameApiRef.current = gameApi;

    const [platforms, setPlatforms] = useState<string[]>(DEFAULT_GAME_PLATFORMS);

    const load = useCallback(() => {
        if (statusRef.current !== "idle") return;

        statusRef.current = "loading";

        gameApiRef.current
            .getGamePlatforms()
            .then((data) => {
                const parsed = normalizeGamePlatformsResponse(data);
                if (parsed) {
                    setPlatforms(parsed);
                    statusRef.current = "loaded";
                } else {
                    setPlatforms(DEFAULT_GAME_PLATFORMS);
                    statusRef.current = "fallback";
                }
            })
            .catch(() => {
                setPlatforms(DEFAULT_GAME_PLATFORMS);
                statusRef.current = "fallback";
            });
    }, []);

    return [platforms, load];
};
