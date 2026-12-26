import { fetchLangPack, importLocales } from "./LocaleUtils";
import { fetchJsonWithTimeout } from "./fetchJsonWithTimeout";

jest.mock("./fetchJsonWithTimeout", () => ({
    fetchJsonWithTimeout: jest.fn(),
}));

const mockedFetchJson = fetchJsonWithTimeout as jest.MockedFunction<typeof fetchJsonWithTimeout>;

describe("LocaleUtils", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("fetchLangPack returns string entries for valid plain object", async () => {
        mockedFetchJson.mockResolvedValueOnce({
            copy: "Copy",
            ignoredNumber: 42,
            ignoredObject: { a: "b" },
        });

        await expect(fetchLangPack("en-US")).resolves.toEqual({ copy: "Copy" });
        expect(mockedFetchJson).toHaveBeenCalledWith(expect.stringMatching(/\/v1\/lang\?locale=en-US$/));
    });

    test.each(["<!DOCTYPE html><html></html>", [], ["a"], null, undefined, 500, true])(
        "fetchLangPack returns {} for non-plain-object response %p",
        async (data) => {
            mockedFetchJson.mockResolvedValueOnce(data);

            await expect(fetchLangPack("ru-RU")).resolves.toEqual({});
        }
    );

    test("fetchLangPack returns {} on 4xx/5xx/network/HTML parse error", async () => {
        mockedFetchJson.mockRejectedValueOnce(new Error("HTTP 502"));
        await expect(fetchLangPack("ru-RU")).resolves.toEqual({});

        mockedFetchJson.mockRejectedValueOnce(new SyntaxError("Unexpected token <"));
        await expect(fetchLangPack("ru-RU")).resolves.toEqual({});
    });

    test("importLocales falls back site to {} and still loads timeAgo when /v1/lang fails", async () => {
        mockedFetchJson.mockRejectedValueOnce(new Error("HTTP 404"));

        const result = await importLocales("en-US");
        expect(result.site).toEqual({});
        expect(result.timeAgo).toBeDefined();
    });
});
