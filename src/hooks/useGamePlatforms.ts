import { useContext, useEffect } from "react";
import { CacheContext } from "../context";
import { DEFAULT_GAME_PLATFORMS } from "../utils/GamePlatforms";

export const useGamePlatforms = (): string[] => {
    const cache = useContext(CacheContext);
    const cachedGamePlatforms = cache?.cachedGamePlatforms;
    const cacheGamePlatforms = cache?.cacheGamePlatforms;

    useEffect(() => {
        if (cacheGamePlatforms) {
            cacheGamePlatforms();
        }
    }, [cacheGamePlatforms]);

    return cachedGamePlatforms && cachedGamePlatforms.length > 0
        ? cachedGamePlatforms
        : DEFAULT_GAME_PLATFORMS;
};
