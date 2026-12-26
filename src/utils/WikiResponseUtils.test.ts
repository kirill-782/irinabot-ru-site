import {
    isPlainObject,
    normalizeBannerList,
    normalizeFeatureFlagsMap,
    normalizeLangMap,
} from "./WikiResponseUtils";

describe("WikiResponseUtils", () => {
    describe("isPlainObject", () => {
        test("returns true for plain objects and null-prototype objects", () => {
            expect(isPlainObject({})).toBe(true);
            expect(isPlainObject({ a: 1 })).toBe(true);
            expect(isPlainObject(Object.create(null))).toBe(true);
        });

        test.each([null, undefined, [], ["a"], "<html></html>", 123, true, new Date(), /abc/])(
            "returns false for %p",
            (value) => {
                expect(isPlainObject(value)).toBe(false);
            }
        );
    });

    describe("normalizeBannerList", () => {
        test("returns valid array of banner objects", () => {
            const banners = [{ id: "1", placement: "ABOVE_GAME_LIST" }];
            expect(normalizeBannerList(banners)).toEqual(banners);
        });

        test("filters out non-object items in array", () => {
            expect(normalizeBannerList([null, "html", 123, { id: "1" }])).toEqual([{ id: "1" }]);
        });

        test.each(["<!DOCTYPE html><html></html>", {}, { error: "not found" }, null, undefined, 42, true])(
            "falls back to empty array for non-array value %p",
            (value) => {
                expect(normalizeBannerList(value)).toEqual([]);
            }
        );
    });

    describe("normalizeLangMap", () => {
        test("keeps only string entries from plain object", () => {
            expect(
                normalizeLangMap({
                    hello: "Привет",
                    empty: "",
                    num: 42,
                    flag: true,
                    nested: { a: "b" },
                    nil: null,
                })
            ).toEqual({
                hello: "Привет",
                empty: "",
            });
        });

        test.each(["<!DOCTYPE html><html></html>", [], ["a"], null, undefined, 42, true, new Date()])(
            "falls back to empty object for non-plain-object value %p",
            (value) => {
                expect(normalizeLangMap(value)).toEqual({});
            }
        );
    });

    describe("normalizeFeatureFlagsMap", () => {
        test("keeps only boolean entries from plain object", () => {
            expect(
                normalizeFeatureFlagsMap({
                    banlist: false,
                    adminList: true,
                    badString: "false",
                    badNumber: 1,
                    nested: {},
                    nil: null,
                })
            ).toEqual({
                banlist: false,
                adminList: true,
            });
        });

        test.each(["<!DOCTYPE html><html></html>", [], [true], null, undefined, 42, false, new Date()])(
            "falls back to empty object for non-plain-object value %p",
            (value) => {
                expect(normalizeFeatureFlagsMap(value)).toEqual({});
            }
        );
    });
});
