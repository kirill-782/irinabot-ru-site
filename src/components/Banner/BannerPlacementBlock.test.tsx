import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import Axios from "axios";
import { AuthContext, AuthContextType, RestContext, RestContextType } from "../../context";
import { WikiService } from "../../services/WikiService";
import { AccessMaskHolder } from "../../utils/AccessMaskHolder";
import BannerPlacementBlock from "./BannerPlacementBlock";

jest.mock("axios");
jest.mock("../Markdown", () => () => null);

const mockedAxios = Axios as jest.Mocked<typeof Axios>;

function renderBlock(wikiApi: WikiService) {
    const authContext = {
        auth: {
            accessMask: new AccessMaskHolder(),
        },
        dispatchAuth: jest.fn(),
    } as unknown as AuthContextType;

    const restContext = {
        wikiApi,
    } as unknown as RestContextType;

    return render(
        <AuthContext.Provider value={authContext}>
            <RestContext.Provider value={restContext}>
                <BannerPlacementBlock placement="ABOVE_GAME_LIST" />
            </RestContext.Provider>
        </AuthContext.Provider>
    );
}

describe("BannerPlacementBlock fail-safe rendering", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("renders banners when /v1/banners returns a valid array", async () => {
        mockedAxios.request.mockResolvedValueOnce({
            data: [
                {
                    id: "banner-1",
                    placement: "ABOVE_GAME_LIST",
                    imageUrl: "https://cdn.example.com/banner.png",
                    clickUrl: "https://api.irinabot.ru/v1/banners/banner-1/click",
                    title: "Promo Banner",
                },
            ],
        });

        const wikiApi = new WikiService({ baseURL: "https://api.irinabot.ru/" });
        renderBlock(wikiApi);

        const img = await screen.findByAltText("Promo Banner");
        expect(img.getAttribute("src")).toBe("https://cdn.example.com/banner.png");
    });

    test("renders empty without throwing when /v1/banners returns HTML string", async () => {
        mockedAxios.request.mockResolvedValueOnce({
            data: "<!DOCTYPE html><html><body>404 Not Found</body></html>",
        });

        const wikiApi = new WikiService({ baseURL: "https://api.irinabot.ru/" });
        const { container } = renderBlock(wikiApi);

        await waitFor(() => {
            expect(mockedAxios.request).toHaveBeenCalledTimes(1);
        });

        expect(container.firstChild).toBeNull();
    });

    test("renders empty without throwing when /v1/banners fails with 502", async () => {
        mockedAxios.request.mockRejectedValueOnce({ response: { status: 502 } });

        const wikiApi = new WikiService({ baseURL: "https://api.irinabot.ru/" });
        const { container } = renderBlock(wikiApi);

        await waitFor(() => {
            expect(mockedAxios.request).toHaveBeenCalledTimes(1);
        });

        expect(container.firstChild).toBeNull();
    });

    test("renders empty without throwing even if wikiApi.getBanners resolves to non-array", async () => {
        const wikiApi = new WikiService({ baseURL: "https://api.irinabot.ru/" });
        wikiApi.getBanners = jest.fn().mockResolvedValue("<html>not an array</html>" as any);

        const { container } = renderBlock(wikiApi);

        await waitFor(() => {
            expect(wikiApi.getBanners).toHaveBeenCalledTimes(1);
        });

        expect(container.firstChild).toBeNull();
    });
});
