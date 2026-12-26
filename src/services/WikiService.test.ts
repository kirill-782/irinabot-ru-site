import Axios from "axios";
import { WikiService } from "./WikiService";

jest.mock("axios");

const mockedAxios = Axios as jest.Mocked<typeof Axios>;

describe("WikiService public fail-safe endpoints", () => {
    const service = new WikiService({ baseURL: "https://api.irinabot.ru/" });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe("getBanners (/v1/banners)", () => {
        test("returns banner list when API returns a valid array", async () => {
            const banners = [
                {
                    id: "b1",
                    placement: "ABOVE_GAME_LIST",
                    imageUrl: "/v1/banners/b1/image",
                    clickUrl: "/v1/banners/b1/click",
                    title: "Promo",
                },
            ];
            mockedAxios.request.mockResolvedValue({ data: banners });

            await expect(service.getBanners("ABOVE_GAME_LIST")).resolves.toEqual(banners);
        });

        test.each(["<!DOCTYPE html><html><body>502</body></html>", {}, { message: "Not Found" }, null, undefined, 502])(
            "returns [] when API resolves with non-array data %p",
            async (data) => {
                mockedAxios.request.mockResolvedValue({ data });

                await expect(service.getBanners("ABOVE_GAME_LIST")).resolves.toEqual([]);
            }
        );

        test("returns [] on 4xx/5xx/network error", async () => {
            mockedAxios.request.mockRejectedValueOnce({ response: { status: 404 } });
            await expect(service.getBanners("GAME_LIST")).resolves.toEqual([]);

            mockedAxios.request.mockRejectedValueOnce({ response: { status: 502 } });
            await expect(service.getBanners("GAME_LIST")).resolves.toEqual([]);

            mockedAxios.request.mockRejectedValueOnce(new Error("Network Error"));
            await expect(service.getBanners("GAME_LIST")).resolves.toEqual([]);
        });
    });

    describe("getLang (/v1/lang)", () => {
        test("returns string map when API returns a valid plain object", async () => {
            mockedAxios.request.mockResolvedValue({
                data: { copy: "Копировать", invalidNumber: 123, nested: { x: "y" } },
            });

            await expect(service.getLang("ru-RU")).resolves.toEqual({ copy: "Копировать" });
        });

        test.each(["<!DOCTYPE html><html></html>", ["a", "b"], null, undefined, 404, true])(
            "returns {} when API resolves with non-plain-object data %p",
            async (data) => {
                mockedAxios.request.mockResolvedValue({ data });

                await expect(service.getLang("ru-RU")).resolves.toEqual({});
            }
        );

        test("returns {} on 4xx/5xx/network error", async () => {
            mockedAxios.request.mockRejectedValueOnce({ response: { status: 404 } });
            await expect(service.getLang("ru-RU")).resolves.toEqual({});

            mockedAxios.request.mockRejectedValueOnce({ response: { status: 502 } });
            await expect(service.getLang("ru-RU")).resolves.toEqual({});

            mockedAxios.request.mockRejectedValueOnce(new Error("Network Error"));
            await expect(service.getLang("ru-RU")).resolves.toEqual({});
        });
    });
});
