import { FeatureFlagData } from "../config/FeatureFlags";
import { fetchFeatureFlags, importFeatureFlags, mergeFeatureFlags } from "./FeatureFlagUtils";
import { fetchJsonWithTimeout } from "./fetchJsonWithTimeout";

jest.mock("./fetchJsonWithTimeout", () => ({
    fetchJsonWithTimeout: jest.fn(),
}));

const mockedFetchJson = fetchJsonWithTimeout as jest.MockedFunction<typeof fetchJsonWithTimeout>;

describe("FeatureFlagUtils", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("mergeFeatureFlags applies only known boolean flags from plain objects", () => {
        const merged = mergeFeatureFlags({
            banlist: false,
            banlistNotifyAction: true,
            adminList: "false",
            entitlements: 0,
            unknownFlag: true,
        });

        expect(merged).toEqual({
            ...FeatureFlagData,
            banlist: false,
            banlistNotifyAction: true,
        });
    });

    test.each(["<!DOCTYPE html><html></html>", [], [true], null, undefined, 123, false])(
        "mergeFeatureFlags ignores non-plain-object response %p",
        (data) => {
            expect(mergeFeatureFlags(data)).toEqual(FeatureFlagData);
        }
    );

    test("fetchFeatureFlags returns {} on error or non-plain-object response", async () => {
        mockedFetchJson.mockRejectedValueOnce(new Error("HTTP 502"));
        await expect(fetchFeatureFlags("webapp")).resolves.toEqual({});

        mockedFetchJson.mockRejectedValueOnce(new SyntaxError("Unexpected token < in JSON"));
        await expect(fetchFeatureFlags("webapp")).resolves.toEqual({});

        mockedFetchJson.mockResolvedValueOnce(["bad"]);
        await expect(fetchFeatureFlags("custom")).resolves.toEqual({});
    });

    test("importFeatureFlags falls back to FeatureFlagData on 4xx/5xx/network/HTML error", async () => {
        mockedFetchJson.mockRejectedValueOnce(new Error("HTTP 404"));
        await expect(importFeatureFlags()).resolves.toEqual(FeatureFlagData);

        mockedFetchJson.mockResolvedValueOnce("<html><body>502</body></html>");
        await expect(importFeatureFlags()).resolves.toEqual(FeatureFlagData);
    });

    test("importFeatureFlags merges valid flags from /v1/features/webapp", async () => {
        mockedFetchJson.mockResolvedValueOnce({ banlist: false, banlistNotifyAction: true });

        await expect(importFeatureFlags()).resolves.toEqual({
            ...FeatureFlagData,
            banlist: false,
            banlistNotifyAction: true,
        });
        expect(mockedFetchJson).toHaveBeenCalledWith(expect.stringMatching(/\/v1\/features\/webapp$/));
    });
});
